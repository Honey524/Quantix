import { NavLink, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiPieChart, FiGrid, FiSliders, FiMessageSquare, FiActivity } from 'react-icons/fi';

const TabNavigation = () => {
  const { company, year } = useParams();
  
  if (!company || !year) return null;

  const tabs = [
    {
      id: 'overview',
      name: 'Overview',
      path: `/workspace/${company}/${year}/overview`,
      icon: FiPieChart,
    },
    {
      id: 'sections',
      name: 'Report Sections',
      path: `/workspace/${company}/${year}/sections`,
      icon: FiGrid,
    },
    {
      id: 'analysis',
      name: 'AI Analysis',
      path: `/workspace/${company}/${year}/analysis`,
      icon: FiSliders,
    },
    {
      id: 'chat',
      name: 'RAG Chat',
      path: `/workspace/${company}/${year}/chat`,
      icon: FiMessageSquare,
    },
    {
      id: 'monitoring',
      name: 'Monitoring',
      path: `/workspace/${company}/${year}/monitoring`,
      icon: FiActivity,
    },

  ];

  return (
    <div className="w-full bg-zinc-950/40 backdrop-blur-md border-b border-zinc-900/60 px-6 overflow-x-auto scrollbar-none">
      <nav className="flex space-x-6 min-w-max">
        {tabs.map((tab) => (
          <NavLink
            key={tab.id}
            to={tab.path}
            className={({ isActive }) =>
              `relative py-3.5 px-1 flex items-center space-x-2 text-xs font-mono tracking-wider uppercase transition-colors focus:outline-none ${
                isActive ? 'text-zinc-100 font-semibold' : 'text-zinc-500 hover:text-zinc-300'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <tab.icon className={`w-4 h-4 ${isActive ? 'text-violet-400' : 'text-zinc-500'}`} />
                <span>{tab.name}</span>
                {isActive && (
                  <motion.div
                    layoutId="activeTabBorder"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-violet-400"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
};

export default TabNavigation;
