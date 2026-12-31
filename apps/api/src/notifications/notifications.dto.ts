import { ArrayMaxSize, ArrayNotEmpty, IsArray, IsIn, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { ROLES } from '../common/auth';

class NotificationBaseDto {
  @IsString() @IsNotEmpty({ message: 'Le titre est obligatoire' }) @MaxLength(120)
  titre: string;

  @IsString() @IsNotEmpty({ message: 'Le message est obligatoire' }) @MaxLength(1000)
  message: string;

  @IsIn(['INFO', 'WARNING', 'URGENT', 'SUCCESS'])
  type: string;
}

export class CreateNotificationDto extends NotificationBaseDto {
  @IsString() @IsNotEmpty()
  userId: string;
}

export class BulkNotificationDto extends NotificationBaseDto {
  @IsArray() @ArrayNotEmpty() @ArrayMaxSize(500) @IsString({ each: true })
  userIds: string[];
}

export class BroadcastNotificationDto extends NotificationBaseDto {
  @IsIn(ROLES, { message: 'Rôle inconnu' })
  role: string;
}
