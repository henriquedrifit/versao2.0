
import React, { useState, useMemo } from 'react';
import { Client, Trailer, Rental, Indication, Reservation } from './types';
import { ClientManager } from './components/ClientManager';
import { TrailerManager } from './components/TrailerManager';
import { RentalScheduler } from './components/RentalScheduler';
import { ContractPage } from './components/ContractPage';
import { ReportsPage } from './components/ReportsPage';
import { GovPage } from './components/GovPage';
import { ReservationPage } from './components/ReservationPage';
import { ActiveRentalsPage } from './components/ActiveRentalsPage';
import { TodaysReturnsPage } from './components/TodaysReturnsPage';
import { LoginPage } from './components/LoginPage';
import { Logo, Squares2X2Icon, ChartBarIcon, BuildingLibraryIcon, ArrowRightOnRectangleIcon, CalendarDaysIcon, KeyIcon, ArrowUturnLeftIcon } from './components/Icons';

interface ContractData {
  client: Client;
  trailer: Trailer;
  rentalDetails: {
    pickupDate: string;
    returnDate: string;
    value: number;
  };
  initialContractContent: string;
}

// Função segura para gerar IDs únicos
const generateId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

// --- DADOS PADRÃO (MOCK) ---
const MOCK_CLIENTS: Client[] = [
    { 
      id: '1', 
      name: 'João da Silva', 
      phone: '11 98765-4321', 
      cpf: '123.456.789-00',
      cnh: '12345678901',
      address: {
        street: 'Rua das Flores',
        number: '123',
        neighborhood: 'Centro',
        city: 'São Paulo'
      }
    },
    { 
      id: '2', 
      name: 'Maria Oliveira', 
      phone: '21 91234-5678', 
      cpf: '987.654.321-00',
      cnh: '09876543210',
      address: {
        street: 'Avenida Brasil',
        number: '1000',
        neighborhood: 'Copacabana',
        city: 'Rio de Janeiro'
      }
    },
];

const MOCK_TRAILERS: Trailer[] = [
    { id: 't1', chassis: '9AB CDE FGH 123456', plate: 'ABC-1234', size: 'Pequena', dimensions: '1.50 x 1.10' },
    { id: 't2', chassis: '9ZY XWV UTS 654321', plate: 'XYZ-5678', size: 'Grande', dimensions: '2.00 x 1.20' },
];

const MOCK_RENTALS: Rental[] = [
      {
        id: 'r1',
        client: MOCK_CLIENTS[0],
        trailer: MOCK_TRAILERS[0],
        rentalDetails: { pickupDate: '2023-10-01', returnDate: '2023-10-03', value: 150, additionalCosts: 0 },
        status: 'completed',
        createdAt: '2023-10-01T10:00:00.000Z'
      },
];

const getTodayString = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// --- HOOK DE PERSISTÊNCIA SÍNCRONA ---
// Substitui o useState e useEffect para garantir que NADA seja perdido
function usePersistentState<T>(key: string, initialValue: T) {
  const dbKey = `PRIME_DB_${key.toUpperCase()}`; // Chave definitiva

  // 1. Inicialização (Lê do armazenamento ou tenta recuperar versões antigas)
  const [state, setState] = useState<T>(() => {
    try {
      // Tenta ler a chave definitiva
      const stored = localStorage.getItem(dbKey);
      if (stored && stored !== "undefined" && stored !== "null") {
        return JSON.parse(stored);
      }

      // TENTATIVA DE RECUPERAÇÃO (Migração de v3, v2, etc.)
      const legacyKeys = [`prime_v3_${key}`, `prime_v2_${key}`, `prime_${key}`];
      for (const legacyKey of legacyKeys) {
         const legacyStored = localStorage.getItem(legacyKey);
         if (legacyStored && legacyStored !== "undefined" && legacyStored !== "null") {
             console.log(`Dados recuperados de ${legacyKey} para ${dbKey}`);
             // Salva imediatamente no novo formato para não perder mais
             localStorage.setItem(dbKey, legacyStored);
             return JSON.parse(legacyStored);
         }
      }

      // Se não achou nada, usa o valor inicial (Mock ou Vazio)
      return initialValue;
    } catch (error) {
      console.error(`Erro fatal ao carregar ${dbKey}:`, error);
      return initialValue;
    }
  });

  // 2. Setter Customizado (Atualiza Estado + Disco ao mesmo tempo)
  const setPersistentState = (value: T | ((val: T) => T)) => {
    try {
      const valueToStore = value instanceof Function ? value(state) : value;
      
      // 1. Atualiza React
      setState(valueToStore);
      
      // 2. Atualiza LocalStorage (Imediato)
      localStorage.setItem(dbKey, JSON.stringify(valueToStore));
    } catch (error) {
      console.error(`Erro ao salvar em ${dbKey}:`, error);
    }
  };

  return [state, setPersistentState] as const;
}

const App: React.FC = () => {
  // Autenticação (Simples, sem hook complexo)
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem('PRIME_AUTH_TOKEN') === 'authenticated';
  });

  // --- ESTADOS PERSISTENTES (Blindados) ---
  const [clients, setClients] = usePersistentState<Client[]>('clients', MOCK_CLIENTS);
  const [trailers, setTrailers] = usePersistentState<Trailer[]>('trailers', MOCK_TRAILERS);
  const [rentals, setRentals] = usePersistentState<Rental[]>('rentals', MOCK_RENTALS);
  const [indications, setIndications] = usePersistentState<Indication[]>('indications', []);
  const [reservations, setReservations] = usePersistentState<Reservation[]>('reservations', []);
  
  // Estados de UI (Não precisam de persistência)
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [selectedTrailerId, setSelectedTrailerId] = useState<string | null>(null);
  
  const [rentalDetails, setRentalDetails] = useState({
    pickupDate: getTodayString(),
    returnDate: getTodayString(),
    value: 0,
  });
  
  const [view, setView] = useState<'dashboard' | 'contract' | 'reports' | 'gov' | 'reservations' | 'active_rentals' | 'todays_returns'>('dashboard');
  const [contractData, setContractData] = useState<ContractData | null>(null);

  // --- HANDLERS ---

  const handleLogin = (status: boolean) => {
    setIsAuthenticated(status);
    if (status) {
        localStorage.setItem('PRIME_AUTH_TOKEN', 'authenticated');
    } else {
        localStorage.removeItem('PRIME_AUTH_TOKEN');
    }
  };

  const handleLogout = () => {
      setIsAuthenticated(false);
      localStorage.removeItem('PRIME_AUTH_TOKEN');
  };

  const selectedClient = useMemo(() => clients.find(c => c.id === selectedClientId), [clients, selectedClientId]);
  const selectedTrailer = useMemo(() => trailers.find(t => t.id === selectedTrailerId), [trailers, selectedTrailerId]);

  // Lógica para filtrar carretinhas disponíveis (não alugadas)
  const availableTrailers = useMemo(() => {
    // Cria um conjunto com os IDs das carretinhas que estão em locações ativas
    const rentedTrailerIds = new Set(
        rentals
            .filter(r => r.status === 'active')
            .map(r => r.trailer.id)
    );

    // Retorna apenas as carretinhas que NÃO estão nesse conjunto
    return trailers.filter(t => !rentedTrailerIds.has(t.id));
  }, [trailers, rentals]);

  const addClient = (client: Omit<Client, 'id'>) => {
    const newClient = { ...client, id: generateId() };
    // O hook usePersistentState garante que isso salve no disco IMEDIATAMENTE
    setClients(prev => [...prev, newClient]);
  };

  const updateClient = (updatedClient: Client) => {
    setClients(prev => prev.map(c => c.id === updatedClient.id ? updatedClient : c));
  };

  const deleteClient = (id: string) => {
    setClients(prev => prev.filter(c => c.id !== id));
    if (selectedClientId === id) {
      setSelectedClientId(null);
    }
  };
  
  const addTrailer = (trailer: Omit<Trailer, 'id'>) => {
    const newTrailer = { ...trailer, id: generateId() };
    setTrailers(prev => [...prev, newTrailer]);
  };

  const deleteTrailer = (id: string) => {
    setTrailers(prev => prev.filter(t => t.id !== id));
    if (selectedTrailerId === id) {
        setSelectedTrailerId(null);
    }
  };
  
  const clearRentals = () => {
    setRentals([]);
  };

  const addIndication = (indication: Omit<Indication, 'id' | 'indicatedAt'>) => {
    const newIndication: Indication = {
        ...indication,
        id: generateId(),
        indicatedAt: new Date().toISOString()
    };
    setIndications(prev => [newIndication, ...prev]);
  };

  const deleteIndication = (id: string) => {
    setIndications(prev => prev.filter(i => i.id !== id));
  };

  const addReservation = (reservation: Omit<Reservation, 'id' | 'createdAt'>) => {
    const newReservation: Reservation = {
        ...reservation,
        id: generateId(),
        createdAt: new Date().toISOString()
    };
    setReservations(prev => [...prev, newReservation]);
  };

  const deleteReservation = (id: string) => {
    setReservations(prev => prev.filter(r => r.id !== id));
  };
  
  const handleRentalDetailChange = (field: keyof typeof rentalDetails, value: string | number) => {
    setRentalDetails(prev => ({ ...prev, [field]: value }));
  };
  
  const handleShowContract = (data: ContractData) => {
    const newRental: Rental = {
        id: generateId(),
        client: data.client,
        trailer: data.trailer,
        rentalDetails: {
            ...data.rentalDetails,
            additionalCosts: 0
        },
        status: 'active', 
        createdAt: new Date().toISOString(),
    };
    setRentals(prev => [newRental, ...prev]);
    setContractData(data);
    // Limpa o valor, mas mantém as datas
    setRentalDetails(prev => ({
        ...prev,
        value: 0
    }));
    // Limpa a seleção de carretinha e cliente para evitar confusão visual no painel
    setSelectedTrailerId(null);
    setSelectedClientId(null);
    
    setView('contract');
  };
  
  const completeRental = (id: string) => {
    setRentals(prev => prev.map(r => r.id === id ? { ...r, status: 'completed' } : r));
  };

  const updateRentalAdditionalCosts = (id: string, cost: number) => {
      setRentals(prev => prev.map(r => 
          r.id === id 
          ? { ...r, rentalDetails: { ...r.rentalDetails, additionalCosts: (r.rentalDetails.additionalCosts || 0) + cost } }
          : r
      ));
  };

  const updateRentalReturnDate = (id: string, newDate: string) => {
    setRentals(prev => prev.map(r => 
        r.id === id 
        ? { ...r, rentalDetails: { ...r.rentalDetails, returnDate: newDate } }
        : r
    ));
  };
  
  const handleReturnToDashboard = () => {
    setView('dashboard');
    setContractData(null);
  }

  const navs = [
    { name: 'Painel', view: 'dashboard', icon: Squares2X2Icon },
    { name: 'Locando', view: 'active_rentals', icon: KeyIcon },
    { name: 'Devolução (hoje)', view: 'todays_returns', icon: ArrowUturnLeftIcon },
    { name: 'Relatórios', view: 'reports', icon: ChartBarIcon },
    { name: 'Gov', view: 'gov', icon: BuildingLibraryIcon },
    { name: 'Reservas', view: 'reservations', icon: CalendarDaysIcon },
  ]

  if (!isAuthenticated) {
      return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-prime-dark text-prime-light p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="mb-8 flex flex-col sm:flex-row items-center justify-between">
          <div className="flex items-center mb-4 sm:mb-0">
            <Logo className="h-12 w-auto text-prime-red" />
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white ml-4">
                Prime <span className="text-gray-400">Escapamentos & Carretinhas</span>
            </h1>
          </div>
          <button 
            onClick={handleLogout} 
            className="flex items-center px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-md transition-colors text-sm"
            title="Sair do Sistema"
          >
            <span className="mr-2">Sair</span>
            <ArrowRightOnRectangleIcon className="h-5 w-5" />
          </button>
        </header>

        {view !== 'contract' && (
          <nav className="mb-6">
            <div className="border-b border-gray-700">
              <div className="flex space-x-4 overflow-x-auto" aria-label="Tabs">
                {navs.map((nav) => (
                  <button
                    key={nav.name}
                    onClick={() => setView(nav.view as any)}
                    className={`
                      ${view === nav.view ? 'border-prime-red text-prime-red' : 'border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-500'}
                      group inline-flex items-center py-3 px-1 border-b-2 font-medium text-sm transition-colors duration-200 whitespace-nowrap
                    `}
                  >
                    <nav.icon className={`-ml-0.5 mr-2 h-5 w-5 ${view === nav.view ? 'text-prime-red' : 'text-gray-500 group-hover:text-gray-400'}`} />
                    <span>{nav.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </nav>
        )}

        {view === 'dashboard' && (
          <main className="grid grid-cols-1 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            <div className="lg:col-span-2 xl:col-span-3 grid grid-cols-1 xl:grid-cols-2 gap-8">
              <ClientManager 
                clients={clients}
                selectedClientId={selectedClientId}
                onSelectClient={setSelectedClientId}
                onAddClient={addClient}
                onUpdateClient={updateClient}
                onDeleteClient={deleteClient}
              />
              <TrailerManager
                trailers={availableTrailers}
                selectedTrailerId={selectedTrailerId}
                onSelectTrailer={setSelectedTrailerId}
                onAddTrailer={addTrailer}
                onDeleteTrailer={deleteTrailer}
              />
            </div>
            <div className="lg:col-span-1 xl:col-span-1">
              <RentalScheduler 
                selectedClient={selectedClient}
                selectedTrailer={selectedTrailer}
                rentalDetails={rentalDetails}
                onDetailChange={handleRentalDetailChange}
                onGenerateContract={handleShowContract}
              />
            </div>
          </main>
        )}
        
        {view === 'active_rentals' && (
            <ActiveRentalsPage
                rentals={rentals}
                onCompleteRental={completeRental}
                onUpdateAdditionalCosts={updateRentalAdditionalCosts}
                onUpdateReturnDate={updateRentalReturnDate}
            />
        )}

        {view === 'todays_returns' && (
            <TodaysReturnsPage
                rentals={rentals}
                onCompleteRental={completeRental}
                onUpdateAdditionalCosts={updateRentalAdditionalCosts}
                onUpdateReturnDate={updateRentalReturnDate}
            />
        )}
        
        {view === 'reports' && (
          <ReportsPage 
            rentals={rentals} 
            trailers={trailers} 
            onDeleteClient={deleteClient} 
            onClearRentals={clearRentals}
          />
        )}

        {view === 'gov' && (
          <GovPage 
            clients={clients} 
            trailers={trailers} 
            indications={indications}
            onAddIndication={addIndication}
            onDeleteIndication={deleteIndication}
          />
        )}

        {view === 'reservations' && (
            <ReservationPage
                clients={clients}
                reservations={reservations}
                onAddReservation={addReservation}
                onDeleteReservation={deleteReservation}
            />
        )}

        {view === 'contract' && contractData && (
          <ContractPage
            client={contractData.client}
            trailer={contractData.trailer}
            rentalDetails={contractData.rentalDetails}
            initialContractContent={contractData.initialContractContent}
            onBack={handleReturnToDashboard}
          />
        )}
      </div>
    </div>
  );
};

export default App;
