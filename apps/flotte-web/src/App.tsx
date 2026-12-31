import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { EtatServeur } from './components/common/EtatServeur';
import { Espace } from './Espace';

function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Espace />
      <EtatServeur />
    </BrowserRouter>
  );
}
export default App;
