import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

function AgentPanel() {
  const { customer } = useContext(AuthContext);

  return (
    <section className="page-container">
      <div className="page-header">
        <span className="eyebrow-label accent">OPERATIONS CONSOLE</span>
        <h1>Agent Panel</h1>
        <p className="subtitle">
          Logged in as agent: {customer?.name || customer?.email || 'Agent'}
        </p>
      </div>

      <div className="card">
        <div className="agent-card-header">
          <h2>Parcel Status Updates</h2>
          <span className="status-pill-neutral">Agent Workspace</span>
        </div>
        <p className="subtitle">
          Placeholder for parcel status updates and hub operations management.
        </p>

        <div className="agent-table-wrap">
          <table className="clean-table">
            <thead>
              <tr>
                <th>Allowed Transition</th>
                <th>Endpoint</th>
                <th>Role Required</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>booked → in-transit → out-for-delivery → delivered</td>
                <td>
                  <code>PATCH /api/v1/parcels/:id/status</code>
                </td>
                <td>agent</td>
              </tr>
              <tr>
                <td>Toggle Hub Operational Status</td>
                <td>
                  <code>PATCH /api/v1/hubs/:id</code>
                </td>
                <td>agent</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export default AgentPanel;
