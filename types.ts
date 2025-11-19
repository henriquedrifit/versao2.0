
export interface Client {
  id: string;
  name: string;
  phone: string;
  cpf: string;
  cnh: string;
  address: {
    street: string;
    number: string;
    neighborhood: string;
    city: string;
  };
}

export interface Trailer {
  id: string;
  chassis: string;
  plate: string;
  size: string; // Modelo (Pequena, Grande, etc.)
  dimensions: string; // Dimensões (ex: 2.00 x 1.20)
}

export interface Rental {
  id: string;
  client: Client;
  trailer: Trailer;
  rentalDetails: {
    pickupDate: string;
    returnDate: string;
    value: number;
    additionalCosts?: number; // Custos extras (multas, danos, etc.)
  };
  status: 'active' | 'completed';
  createdAt: string; // ISO string date
}

export interface Indication {
  id: string;
  clientName: string;
  clientCpf: string;
  trailerPlate: string;
  indicatedAt: string; // ISO string date
}

export interface Reservation {
  id: string;
  clientId: string;
  trailerType: string;
  date: string;
  deposit: number;
  createdAt: string;
}