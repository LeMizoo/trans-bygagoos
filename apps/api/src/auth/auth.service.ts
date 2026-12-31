import { ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { randomInt } from 'crypto';
import { AuthUser, MOBILES } from '../common/auth';
import { userScope, USER_WITH_ORG } from '../common/scope';
import { PrismaService } from '../prisma/prisma.service';
import { LoginByCodeDto } from './dto/login-by-code.dto';
import { RegisterDto } from './dto/register.dto';
import { LoginThrottleService } from './login-throttle.service';

const BCRYPT_ROUNDS = 10;
const MAX_PER_ACCOUNT = 8;
const MAX_PER_IP = 60;
const MAX_REGISTER_PER_IP = 10;
// Empreinte factice : une identité inconnue prend le même temps de réponse qu'un mauvais mot de passe.
const DUMMY_HASH = bcrypt.hashSync('compte-inexistant', BCRYPT_ROUNDS);

const isHash = (value: string) => /^\$2[aby]\$/.test(value);

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly throttle: LoginThrottleService,
  ) {}

  async login(email: string, password: string, ip: string) {
    const accountKey = `compte:${email.toLowerCase()}`;
    this.throttle.hit(`ip:${ip}`, MAX_PER_IP);
    this.throttle.hit(accountKey, MAX_PER_ACCOUNT);

    const user = await this.prisma.user.findFirst({
      where: { email: { in: [email, email.toLowerCase()] } },
      select: { ...USER_WITH_ORG, password: true },
    });
    const valid = await bcrypt.compare(password, user?.password || DUMMY_HASH);
    if (!user?.password || !valid) throw new UnauthorizedException('Email ou mot de passe incorrect');
    this.assertActif(user.statut);

    this.throttle.reset(accountKey);
    await this.log(user.id, 'LOGIN_WEB', `Connexion de ${this.nomComplet(user)}`);
    const { password: _, ...profil } = user;
    return { user: profil, token: this.sign(user.id) };
  }

  async loginByCode({ codeAcces, pin }: LoginByCodeDto, role: string, ip: string) {
    const accountKey = `compte:${codeAcces}`;
    this.throttle.hit(`ip:${ip}`, MAX_PER_IP);
    this.throttle.hit(accountKey, MAX_PER_ACCOUNT);

    const user = await this.prisma.user.findUnique({
      where: { codeAcces },
      select: { ...USER_WITH_ORG, pin: true },
    });
    const valid = await this.checkPin(pin, user?.pin);
    if (!user || !valid || user.role !== role) throw new UnauthorizedException("Code d'accès ou PIN incorrect");
    this.assertActif(user.statut);

    this.throttle.reset(accountKey);
    // Les anciens PIN étaient enregistrés en clair : on les chiffre à la première connexion réussie.
    if (!isHash(user.pin)) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { pin: await bcrypt.hash(pin, BCRYPT_ROUNDS) },
      });
    }
    await this.log(user.id, 'LOGIN_MOBILE', `Connexion mobile de ${this.nomComplet(user)}`);
    const { pin: _, ...profil } = user;
    return { user: profil, access_token: this.sign(user.id) };
  }

  /** Toute inscription reste en attente jusqu'à sa validation par un administrateur. */
  async register(dto: RegisterDto, ip: string) {
    this.throttle.hit(`inscription:${ip}`, MAX_REGISTER_PER_IP);
    await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        password: await bcrypt.hash(dto.password, BCRYPT_ROUNDS),
        nom: dto.nom,
        prenom: dto.prenom,
        role: dto.activite === 'flotte' ? 'GERANT_FLOTTE' : 'GERANT_COOP',
        statut: 'EN_ATTENTE',
      },
    });
    return { message: 'Votre demande est enregistrée. Notre équipe active votre compte après vérification.' };
  }

  async me(userId: string) {
    return this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: USER_WITH_ORG });
  }

  /** Le PIN n'est lisible que dans cette réponse : seule son empreinte est conservée. */
  async generateAccessCodes(actor: AuthUser, userId: string) {
    const user = await this.prisma.user.findFirst({ where: { AND: [{ id: userId }, userScope(actor)] } });
    if (!user) throw new NotFoundException('Utilisateur introuvable');
    if (!MOBILES.includes(user.role)) throw new ForbiddenException("Les codes d'accès sont réservés aux chauffeurs et livreurs");

    const codeAcces = user.codeAcces ?? (await this.generateUniqueCode(user.role));
    const pin = randomInt(0, 10_000).toString().padStart(4, '0');
    await this.prisma.user.update({
      where: { id: userId },
      data: { codeAcces, pin: await bcrypt.hash(pin, BCRYPT_ROUNDS) },
    });
    await this.log(actor.id, 'CODES_GENERES', `Nouveau PIN pour ${this.nomComplet(user)}`);
    return { userId, codeAcces, pin };
  }

  private async generateUniqueCode(role: string): Promise<string> {
    const prefix = role === 'CHAUFFEUR' ? 'BYG-CH' : 'BYG-LV';
    // On allonge le code lorsque les plus courts sont presque tous pris.
    for (const digits of [3, 4, 5, 6]) {
      for (let i = 0; i < 10; i++) {
        const code = prefix + randomInt(10 ** (digits - 1), 10 ** digits);
        if (!(await this.prisma.user.findUnique({ where: { codeAcces: code }, select: { id: true } }))) return code;
      }
    }
    throw new Error("Aucun code d'accès disponible");
  }

  private checkPin(pin: string, stored?: string | null): Promise<boolean> | boolean {
    if (stored && !isHash(stored)) return stored === pin;
    return bcrypt.compare(pin, stored || DUMMY_HASH).then((ok) => ok && !!stored);
  }

  private assertActif(statut: string) {
    if (statut === 'EN_ATTENTE') throw new ForbiddenException('Votre compte est en attente de validation par notre équipe.');
    if (statut !== 'ACTIF') throw new ForbiddenException('Votre compte est désactivé. Contactez le support.');
  }

  private sign(userId: string) {
    return this.jwtService.sign({ sub: userId });
  }

  private nomComplet(user: { nom?: string | null; prenom?: string | null }) {
    return [user.prenom, user.nom].filter(Boolean).join(' ') || 'un utilisateur';
  }

  private log(userId: string, action: string, details: string) {
    return this.prisma.log.create({ data: { userId, action, details } });
  }
}
