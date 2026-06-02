import api from './axios';

export const getAvailableSections = async () => {
  const response = await api.get('/available-sections');
  return response.data;
};

export const analyzeSection = async (companyName, year, ticker, section) => {
  const response = await api.post('/analyze-section', {
    company_name: companyName,
    year: year,
    ticker: ticker,
    section: section,
  });
  return response.data;
};
