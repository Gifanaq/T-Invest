export type DataSource = 'moex';
export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface DataLoadParams {
  source: DataSource;
  instruments: string[];
  dateFrom: string;
  dateTo: string;
}

export interface DatasetInstrument {
  id: string;
  ticker: string;
  name: string;
  isTradable: boolean;
  type: 'share' | 'index';
}

export interface DataVersion {
  timeframe?: string;
  id: string;
  name: string;
  loadedAt: string;
  periodFrom: string;
  periodTo: string;
  instrumentsCount: number;
  candlesCount: number;
  isActive: boolean;
  status?: 'downloading' | 'ready' | 'failed';
  error?: string | null;
  instruments?: readonly DatasetInstrument[];
}
