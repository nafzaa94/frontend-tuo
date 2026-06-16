import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { surveyAPI } from '../api/client';
import { Plus, Eye, Edit2, Trash2, Calendar, Search } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import '../styles/dashboard.css';

export default function SurveysPage() {
  const [surveys, setSurveys] = useState<any[]>([]);
  const [filteredSurveys, setFilteredSurveys] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  
  const admin = useAuthStore((s) => s.admin);
  const isSuperAdmin = useAuthStore((s) => s.isSuperAdmin());

  useEffect(() => {
    (async () => {
      try {
        const res = await surveyAPI.getSurveys();
        let surveysData = res.data;
        
        // Filter for regular ADMIN - only show their own surveys
        if (!isSuperAdmin && admin?.id) {
          surveysData = surveysData.filter((s: any) => s.created_by === admin.id);
        }
        
        setSurveys(surveysData);
        setFilteredSurveys(surveysData);
      } catch (e) {
        console.error('Failed to fetch surveys', e);
      } finally {
        setLoading(false);
      }
    })();
  }, [isSuperAdmin, admin]);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredSurveys(surveys);
    } else {
      const filtered = surveys.filter((survey) =>
        survey.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        survey.description?.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredSurveys(filtered);
    }
  }, [searchQuery, surveys]);

  const handleDelete = async (id: string) => {
    if (!window.confirm('Padam Tugasan ini?')) return;
    try {
      await surveyAPI.deleteSurvey(id);
      setSurveys((s) => s.filter((x) => x.id !== id));
    } catch (e) {
      console.error('Failed to delete survey', e);
    }
  };

  const getStatusLabel = (status: string) => (status === 'published' ? 'Diterbitkan' : 'Draf');

  return (
    <div className="dashboard surveys-page">
      <div className="surveys-header-fixed">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Cari Tugasan..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>
        <button
          className="btn btn-primary"
          onClick={() => navigate('/survey/new')}
          title="Tambah Tugasan Baharu"
        >
          <Plus size={18} />
          Tambah Tugasan
        </button>
      </div>

      <main className="dashboard-main">

        {loading ? (
          <div className="loading">Memuatkan Tugasan...</div>
        ) : surveys.length === 0 ? (
          <div className="empty-state">
            <h2>Tiada Tugasan lagi</h2>
            <p>Cipta Tugasan pertama anda untuk bermula</p>
          </div>
        ) : filteredSurveys.length === 0 ? (
          <div className="empty-state">
            <h2>Tiada hasil carian</h2>
            <p>Tiada Tugasan yang sepadan dengan "{searchQuery}"</p>
          </div>
        ) : (
          <div className="surveys-grid">
            {filteredSurveys.map((survey: any) => (
              <div key={survey.id} className="survey-card">
                <div className="survey-header">
                  <h3>{survey.title}</h3>
                  <span className={`status-badge ${survey.status}`}>{getStatusLabel(survey.status)}</span>
                </div>
                <p className="survey-description">{survey.description}</p>
                <div className="survey-footer">
                  <small><Calendar size={14} /> {new Date(survey.created_at).toLocaleDateString()}</small>
                  <div className="survey-actions">
                    <button className="action-btn" title="Ubah" onClick={() => navigate(`/survey/${survey.id}`)}>
                      <Edit2 size={16} />
                    </button>
                    <button className="action-btn" title="Respons" onClick={() => navigate(`/survey/${survey.id}/responses`)}>
                      <Eye size={16} />
                    </button>
                    <button className="action-btn delete" title="Padam" onClick={() => handleDelete(survey.id)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
