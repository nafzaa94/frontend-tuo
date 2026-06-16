import React, { useState, useEffect } from 'react';
import { ArrowLeft, Search, Download, Filter } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import '../styles/dashboard.css';
import '../styles/audit-logs.css';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

interface AuditLog {
  id: string;
  user_id: string;
  user_type: string;
  user_name: string;
  action: string;
  resource_type: string;
  resource_id: string;
  details: string;
  ip_address: string;
  user_agent: string;
  created_at: string;
}

const AuditLogsPage: React.FC = () => {
  const navigate = useNavigate();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterAction, setFilterAction] = useState('');
  const [filterUserType, setFilterUserType] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalLogs, setTotalLogs] = useState(0);

  useEffect(() => {
    fetchLogs();
  }, [currentPage]);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/audit-logs?page=${currentPage}&limit=50`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch audit logs');
      }

      const data = await response.json();
      setLogs(data.logs);
      setTotalPages(data.pagination.totalPages);
      setTotalLogs(data.pagination.totalLogs);
    } catch (error) {
      console.error('Error fetching audit logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = logs.filter(log => {
    const matchesSearch = 
      log.user_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.action?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.details?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.resource_type?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesAction = !filterAction || log.action === filterAction;
    const matchesUserType = !filterUserType || log.user_type === filterUserType;

    return matchesSearch && matchesAction && matchesUserType;
  });

  const exportToCSV = () => {
    const headers = ['Timestamp', 'User', 'User Type', 'Action', 'Resource Type', 'Details', 'IP Address'];
    const csvData = filteredLogs.map(log => [
      new Date(log.created_at).toLocaleString('ms-MY'),
      log.user_name,
      log.user_type === 'admin' ? 'Pentadbir' : 'Pengguna',
      log.action,
      log.resource_type,
      log.details,
      log.ip_address
    ]);

    const csvContent = [
      headers.join(','),
      ...csvData.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `audit-logs-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const getActionBadgeClass = (action: string) => {
    switch (action) {
      case 'LOGIN': return 'badge-info';
      case 'CREATE': return 'badge-success';
      case 'UPDATE': return 'badge-warning';
      case 'DELETE': return 'badge-danger';
      case 'PUBLISH': return 'badge-primary';
      case 'DOWNLOAD': return 'badge-info';
      case 'SUBMIT': return 'badge-success';
      default: return 'badge-default';
    }
  };

  const getResourceTypeLabel = (type: string) => {
    const labels: { [key: string]: string } = {
      'auth': 'Pengesahan',
      'survey': 'Tugasan',
      'admin_user': 'Pentadbir',
      'mobile_user': 'Pengguna',
      'question': 'Soalan',
      'response': 'Respons'
    };
    return labels[type] || type;
  };

  return (
    <div className="dashboard-container">
      <div className="audit-logs-header-fixed">
        <div className="header-top">
          <button className="back-btn" onClick={() => navigate('/dashboard')}>
            <ArrowLeft size={20} />
            Kembali
          </button>
          <h1>Log Audit</h1>
        </div>

        <div className="audit-controls">
          <div className="search-filter-group">
            <div className="search-box">
              <Search size={18} />
              <input
                type="text"
                placeholder="Cari log..."
                className="search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <select
              className="filter-select"
              value={filterAction}
              onChange={(e) => setFilterAction(e.target.value)}
            >
              <option value="">Semua Tindakan</option>
              <option value="LOGIN">LOGIN</option>
              <option value="CREATE">CREATE</option>
              <option value="UPDATE">UPDATE</option>
              <option value="DELETE">DELETE</option>
              <option value="PUBLISH">PUBLISH</option>
              <option value="DOWNLOAD">DOWNLOAD</option>
              <option value="SUBMIT">SUBMIT</option>
            </select>

            <select
              className="filter-select"
              value={filterUserType}
              onChange={(e) => setFilterUserType(e.target.value)}
            >
              <option value="">Semua Pengguna</option>
              <option value="admin">Pentadbir</option>
              <option value="mobile_user">Pengguna Aplikasi</option>
            </select>
          </div>

          <button className="btn btn-secondary" onClick={exportToCSV}>
            <Download size={18} />
            Eksport CSV
          </button>
        </div>
      </div>

      <div className="audit-logs-page">
        {loading ? (
          <div className="loading-state">
            <p>Memuatkan log audit...</p>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="empty-state">
            <Filter size={48} />
            <p>Tiada log audit dijumpai</p>
            {(searchQuery || filterAction || filterUserType) && (
              <button
                className="btn-link"
                onClick={() => {
                  setSearchQuery('');
                  setFilterAction('');
                  setFilterUserType('');
                }}
              >
                Kosongkan penapis
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="audit-info">
              <p>Menunjukkan {filteredLogs.length} log daripada {totalLogs} jumlah</p>
            </div>

            <div className="audit-logs-table-container">
              <table className="audit-logs-table">
                <thead>
                  <tr>
                    <th>Masa</th>
                    <th>Pengguna</th>
                    <th>Jenis</th>
                    <th>Tindakan</th>
                    <th>Sumber</th>
                    <th>Butiran</th>
                    <th>IP Address</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="timestamp-cell">
                        {new Date(log.created_at).toLocaleString('ms-MY', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </td>
                      <td className="user-cell">{log.user_name}</td>
                      <td>
                        <span className={`user-type-badge ${log.user_type === 'admin' ? 'badge-admin' : 'badge-user'}`}>
                          {log.user_type === 'admin' ? 'Pentadbir' : 'Pengguna'}
                        </span>
                      </td>
                      <td>
                        <span className={`action-badge ${getActionBadgeClass(log.action)}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="resource-cell">{getResourceTypeLabel(log.resource_type)}</td>
                      <td className="details-cell">{log.details}</td>
                      <td className="ip-cell">{log.ip_address}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="pagination">
                <button
                  className="btn btn-secondary"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(currentPage - 1)}
                >
                  Sebelumnya
                </button>
                <span className="pagination-info">
                  Halaman {currentPage} daripada {totalPages}
                </span>
                <button
                  className="btn btn-secondary"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(currentPage + 1)}
                >
                  Seterusnya
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AuditLogsPage;
