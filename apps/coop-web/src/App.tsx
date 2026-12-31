import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { EtatServeur } from './components/common/EtatServeur';
import { Espace } from './Espace';

function App() {
  return (
    <BrowserRouter>
      <Espace />
      <EtatServeur />
    </BrowserRouter>
  );
}
export default App;
