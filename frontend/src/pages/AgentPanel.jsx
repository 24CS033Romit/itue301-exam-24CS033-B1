import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

function AgentPanel() {
  const { customer } = useContext(AuthContext);

  return (
    <section className="page-container">
      <div className="page-header">
        <h1>Agent Panel</h1>
        <p className="subtitle">
          Logged in as agent: {customer?.name || customer?.email || 'Agent'}
        </p>
      </div>

      <div className="card">
        <h2>Parcel Status Updates</h2>
        <p className="subtitle">
          Placeholder for parcel status updates and hub operations management.
        </p>
      </div>
    </section>
  );
}

export default AgentPanel;
