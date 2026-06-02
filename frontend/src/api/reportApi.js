import api from './axios';

export const processReport = async (file, companyName, year) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('company_name', companyName);
  formData.append('year', year);

  const response = await api.post('/process-report', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export const discoverAndProcess = async (companyName, year, ticker = '') => {
  const response = await api.post('/discover-and-process', {
    company_name: companyName,
    year: year,
    ticker: ticker,
  });
  return response.data;
};

export const getReportSections = async (companyName, year, ticker = '') => {
  const response = await api.get('/report-sections', {
    params: {
      company_name: companyName,
      year: year,
      ticker: ticker,
    },
  });
  return response.data;
};

