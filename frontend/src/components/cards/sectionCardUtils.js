export const formatSectionTitle = (section) => {
  if (!section) return '';
  
  // Handle special cases
  if (section === 'mdna') return 'Management Discussion & Analysis';
  if (section === 'fcf') return 'Free Cash Flow';
  if (section === 'capex_expansion') return 'Capital Expenditure & Expansion';
  if (section === 'auditor_report') return "Auditor's Report";
  
  return section
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
};
