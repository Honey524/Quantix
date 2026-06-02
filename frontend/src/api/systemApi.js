import api from './axios';

export const getVectorStats = async () => {
  const response = await api.get('/vector-stats');
  return response.data;
};

export const deleteCompanyData = async (companyName, year) => {
  const response = await api.delete('/delete-company-data', {
    data: {
      company_name: companyName,
      year: year,
    },
  });
  return response.data;
};

export const getRagHealth = async () => {
  const response = await api.get('/rag-health');
  return response.data;
};

export const getFinancialHealth = async () => {
  const response = await api.get('/financial-health');
  return response.data;
};

export const searchCompanies = async (query) => {
  const response = await api.get('/search', {
    params: { q: query },
  });
  return response.data;
};

export const getStockData = async (symbol) => {
  const response = await api.get('/stock-data', {
    params: { symbol: symbol },
  });
  return response.data;
};

export const runScreenerScan = async (query, filters, limit = 50, offset = 0) => {
  const response = await api.post('/screener/scan', {
    query: query,
    filters: filters,
    limit,
    offset,
  });
  return response.data;
};

export const parseScreenerQuery = async (query) => {
  const response = await api.post('/screener/parse-query', {
    query: query
  }, {
    timeout: 4000,
  });
  return response.data;
};
