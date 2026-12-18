export type DataSource = 'moex';

export interface DataLoadParams {
  source: DataSource;
  instruments: string[];
  dateFrom: string;
  dateTo: string;
}
