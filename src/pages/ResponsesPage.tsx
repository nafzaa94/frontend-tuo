import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { responseAPI } from '../api/client';
import { ChevronLeft, BarChart3, Search, Eye, Users } from 'lucide-react';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import '../styles/responses.css';

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

export default function ResponsesPage() {
  const { surveyId } = useParams();
  const navigate = useNavigate();

  const [responses, setResponses] = useState<any[]>([]);
  const [filteredResponses, setFilteredResponses] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'responses' | 'analytics'>('responses');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedResponse, setSelectedResponse] = useState<any>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  useEffect(() => {
    if (surveyId) {
      fetchData();
    }
  }, [surveyId]);

  useEffect(() => {
    if (searchTerm.trim() === '') {
      setFilteredResponses(responses);
    } else {
      const filtered = responses.filter((r: any) => 
        r.user_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.user_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.user_jabatan?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredResponses(filtered);
    }
  }, [searchTerm, responses]);

  const fetchData = async () => {
    try {
      console.log('Fetching data for survey:', surveyId);
      const [responsesRes, analyticsRes] = await Promise.all([
        responseAPI.getResponses(surveyId!),
        responseAPI.getAnalytics(surveyId!),
      ]);
      console.log('Responses data:', responsesRes.data);
      console.log('Analytics data:', analyticsRes.data);
      setResponses(responsesRes.data || []);
      setFilteredResponses(responsesRes.data || []);
      setAnalytics(analyticsRes.data);
    } catch (error: any) {
      console.error('Failed to fetch data:', error);
      console.error('Error details:', error.response?.data);
      setResponses([]);
      setFilteredResponses([]);
    } finally {
      setLoading(false);
    }
  };

  // Transform dynamic table response to answers array format for modal display
  const transformResponseToAnswers = (response: any) => {
    const answers: any[] = [];
    
    // Get the analytics array from the analytics object
    const analyticsArray = analytics?.analytics || [];
    
    // Loop through all keys in response object
    Object.keys(response).forEach(key => {
      // Skip metadata columns
      if (['id', 'user_id', 'user_name', 'user_email', 'submitted_at', 
           'group_id', 'group_name', 'pejabat', 'schema_name'].includes(key)) {
        return;
      }
      
      // This is a question column (starts with q_)
      if (key.startsWith('q_')) {
        const value = response[key];
        
        // Try to find question text from analytics data
        let questionText = '';
        let questionType = 'text';
        
        const matchingQuestion = analyticsArray.find((a: any) => {
          const columnName = a.column_name || a.question_text?.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, '_');
          return key === columnName || key.includes(a.id?.substring(0, 6));
        });
        
        if (matchingQuestion) {
          // Use alias if available, otherwise use question text
          questionText = matchingQuestion.alias || matchingQuestion.question_text;
          questionType = matchingQuestion.question_type || 'text';
        } else {
          // Fallback: extract from column name
          const parts = key.split('_');
          questionText = parts.slice(1, -1).join(' ').replace(/\b\w/g, c => c.toUpperCase());
        }
        
        let answerText = value;
        
        if (value && typeof value === 'object') {
          // Check if it's location data
          if (value.latitude && value.longitude) {
            questionType = 'map';
            answerText = JSON.stringify(value);
          } else {
            answerText = JSON.stringify(value);
          }
        }
        
        answers.push({
          id: key,
          question_text: questionText,
          question_type: questionType,
          answer_text: answerText,
          answer_value: value
        });
      }
    });
    
    return answers;
  };

  const handleViewDetails = (response: any) => {
    // Transform the response to include answers array
    const transformedResponse = {
      ...response,
      answers: transformResponseToAnswers(response)
    };
    setSelectedResponse(transformedResponse);
    setShowDetailModal(true);
  };

  if (loading) return <div className="loading">Memuatkan...</div>;

  return (
    <div className="responses-page">
      <div className="responses-header-actions">
        <h1>Respons Tugasan</h1>
        <button onClick={() => navigate('/surveys')} className="back-btn">
          <ChevronLeft size={18} />
          Kembali
        </button>
      </div>

      <main className="responses-main">
        <div className="tab-navigation">
          <button
            className={`tab-btn ${activeTab === 'responses' ? 'active' : ''}`}
            onClick={() => setActiveTab('responses')}
          >
            Respons ({responses.length})
          </button>
          <button
            className={`tab-btn ${activeTab === 'analytics' ? 'active' : ''}`}
            onClick={() => setActiveTab('analytics')}
          >
            <BarChart3 size={18} />
            Analitik
          </button>
        </div>

        {activeTab === 'responses' ? (
          <div className="responses-table-container">
            <div className="search-bar">
              <Search size={18} />
              <input
                type="text"
                placeholder="Cari pengguna, email atau jabatan..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {filteredResponses.length === 0 ? (
              <div className="empty-state">
                <p>{searchTerm ? 'Tiada respons yang sepadan' : 'Tiada respons lagi'}</p>
              </div>
            ) : (
              <>
                {console.log('Rendering table with responses:', filteredResponses)}
                <table className="responses-table">
                  <thead>
                    <tr>
                      <th>Nama Pengguna</th>
                      <th>Email</th>
                      <th>Telefon</th>
                      <th>Jabatan</th>
                      <th>Kumpulan</th>
                      <th>Tarikh Hantar</th>
                      <th>Tindakan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredResponses.map((response: any) => {
                      console.log('Rendering response row:', response);
                      return (
                        <tr key={response.id}>
                          <td>{response.user_name || '-'}</td>
                          <td>{response.user_email || '-'}</td>
                          <td>{response.user_phone || '-'}</td>
                          <td>{response.pejabat || response.user_jabatan || '-'}</td>
                          <td>
                            <div className="group-badges">
                              {response.group_name ? (
                                <span className="group-badge">
                                  {response.group_name}
                                </span>
                              ) : response.user_groups && response.user_groups.length > 0 ? (
                                response.user_groups.map((group: any) => (
                                  <span key={group.id} className="group-badge">
                                    {group.name}
                                  </span>
                                ))
                              ) : (
                                '-'
                              )}
                            </div>
                          </td>
                          <td>{new Date(response.submitted_at).toLocaleString('ms-MY')}</td>
                          <td>
                            <button 
                              className="view-btn"
                              onClick={() => handleViewDetails(response)}
                              title="Lihat Jawapan"
                            >
                              <Eye size={16} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </>
            )}
          </div>
        ) : (
          <div className="analytics-container">
            {/* Group Breakdown Section */}
            {analytics?.groupBreakdown && analytics.groupBreakdown.length > 0 && (
              <div className="group-breakdown-section">
                <h2><Users size={20} /> Pecahan Mengikut Kumpulan</h2>
                
                {/* Group Stats Cards */}
                <div className="group-stats">
                  {analytics.groupBreakdown.map((group: any) => (
                    <div key={group.id} className="group-stat-card">
                      <h3>{group.group_name}</h3>
                      <p className="group-pejabat">{group.pejabat}</p>
                      <div className="stat-numbers">
                        <div className="stat-item">
                          <span className="stat-label">Respons</span>
                          <span className="stat-value">{group.response_count}</span>
                        </div>
                        <div className="stat-item">
                          <span className="stat-label">Pengguna Unik</span>
                          <span className="stat-value">{group.unique_users}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Group Chart */}
                <div className="chart-container">
                  <h3>Graf Respons Mengikut Kumpulan</h3>
                  <Bar
                    data={{
                      labels: analytics.groupBreakdown.map((g: any) => g.group_name),
                      datasets: [{
                        label: 'Bilangan Respons',
                        data: analytics.groupBreakdown.map((g: any) => g.response_count),
                        backgroundColor: 'rgba(30, 58, 138, 0.8)',
                        borderColor: 'rgba(30, 58, 138, 1)',
                        borderWidth: 2,
                      }]
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: {
                        legend: {
                          display: true,
                          position: 'top',
                        },
                        title: {
                          display: false,
                        }
                      },
                      scales: {
                        y: {
                          beginAtZero: true,
                          ticks: {
                            stepSize: 1
                          }
                        }
                      }
                    }}
                  />
                </div>
              </div>
            )}

            {/* Question Analytics */}
            <h2>Analitik Soalan</h2>
            <div className="analytics-table-container">
              {analytics?.analytics.map((item: any) => (
                <div key={item.questionId} className="question-analytics-section">
                  <div className="question-header">
                    <h3>{item.alias || item.question_text}</h3>
                    {item.alias && (
                      <small style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.85rem' }}>
                        {item.question_text}
                      </small>
                    )}
                    <span className="question-type-badge">{item.question_type}</span>
                    <span className="response-count-badge">{item.total_responses} respons</span>
                  </div>
                  
                  <div className="responses-table-wrapper">
                    <table className="responses-table">
                      <thead>
                        <tr>
                          <th>No.</th>
                          <th>Jawapan</th>
                        </tr>
                      </thead>
                      <tbody>
                        {item.responses.map((resp: any, idx: number) => {
                          let imageUrl = null;
                          let locationData = null;
                          let displayText = resp;
                          
                          // Try to parse if it's JSON string
                          try {
                            const parsed = typeof resp === 'string' ? JSON.parse(resp) : resp;
                            
                            // Check for location/map data
                            if (parsed.latitude && parsed.longitude) {
                              locationData = {
                                latitude: parsed.latitude,
                                longitude: parsed.longitude
                              };
                              displayText = null;
                            }
                            // Check for image
                            else if (parsed.base64) {
                              imageUrl = `data:image/jpeg;base64,${parsed.base64}`;
                            } else if (parsed.uri && (parsed.uri.startsWith('http') || parsed.uri.startsWith('data:'))) {
                              imageUrl = parsed.uri;
                            } else if (parsed.url) {
                              imageUrl = parsed.url;
                            } else if (Array.isArray(parsed)) {
                              displayText = parsed.join(', ');
                            } else {
                              displayText = JSON.stringify(parsed, null, 2);
                            }
                          } catch {
                            // Check if it's direct URL or base64
                            if (typeof resp === 'string' && (resp.startsWith('http') || resp.startsWith('data:image') || resp.startsWith('/uploads'))) {
                              imageUrl = resp.startsWith('/uploads') ? `https://luosurvey.mdtangkak.gov.my:8443${resp}` : resp;
                            } else if (typeof resp === 'string') {
                              displayText = resp.replace(/^["']|["']$/g, '');
                            }
                          }
                          
                          return (
                            <tr key={idx}>
                              <td className="row-number">{idx + 1}</td>
                              <td className="answer-cell">
                                {imageUrl ? (
                                  <img 
                                    src={imageUrl} 
                                    alt="Jawapan"
                                    className="table-response-image"
                                  />
                                ) : locationData ? (
                                  <div className="table-location">
                                    <span className="location-icon">📍</span>
                                    <span>{locationData.latitude.toFixed(6)}, {locationData.longitude.toFixed(6)}</span>
                                  </div>
                                ) : (
                                  <span className="text-answer">{displayText}</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Response Detail Modal */}
      {showDetailModal && selectedResponse && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="modal-content response-detail-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Butiran Respons</h2>
              <button className="close-btn" onClick={() => setShowDetailModal(false)}>×</button>
            </div>
            
            <div className="response-user-info">
              <div className="info-row">
                <span className="info-label">Nama:</span>
                <span className="info-value">{selectedResponse.user_name || '-'}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Email:</span>
                <span className="info-value">{selectedResponse.user_email || '-'}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Telefon:</span>
                <span className="info-value">{selectedResponse.user_phone || '-'}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Jabatan:</span>
                <span className="info-value">{selectedResponse.pejabat || selectedResponse.user_jabatan || '-'}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Kumpulan:</span>
                <span className="info-value">
                  {selectedResponse.group_name 
                    ? selectedResponse.group_name
                    : selectedResponse.user_groups && selectedResponse.user_groups.length > 0 
                      ? selectedResponse.user_groups.map((g: any) => g.name).join(', ')
                      : '-'
                  }
                </span>
              </div>
              <div className="info-row">
                <span className="info-label">Tarikh Hantar:</span>
                <span className="info-value">
                  {new Date(selectedResponse.submitted_at).toLocaleString('ms-MY')}
                </span>
              </div>
            </div>

            <div className="response-answers">
              <h3>Jawapan:</h3>
              {selectedResponse.answers.map((answer: any) => {
                let imageUrl = null;
                let locationData = null;
                let displayText = answer.answer_text;
                
                // First check if there's image_url column (for image type questions)
                if (answer.image_url) {
                  // If it's a relative path, prepend API URL
                  if (answer.image_url.startsWith('/uploads')) {
                    imageUrl = `https://luosurvey.mdtangkak.gov.my:8443${answer.image_url}`;
                  } else if (answer.image_url.startsWith('http') || answer.image_url.startsWith('data:')) {
                    imageUrl = answer.image_url;
                  }
                }
                // If no image_url, try parsing answer_text
                else {
                  try {
                    const parsed = JSON.parse(answer.answer_text);
                    
                    // Check for location data
                    if (parsed.latitude && parsed.longitude) {
                      locationData = {
                        latitude: parsed.latitude,
                        longitude: parsed.longitude
                      };
                    }
                    // Check for image in parsed JSON
                    else if (parsed.url) {
                      if (parsed.url.startsWith('/uploads')) {
                        imageUrl = `https://luosurvey.mdtangkak.gov.my:8443${parsed.url}`;
                      } else {
                        imageUrl = parsed.url;
                      }
                    } else if (parsed.uri && (parsed.uri.startsWith('http') || parsed.uri.startsWith('data:'))) {
                      imageUrl = parsed.uri;
                    } else if (parsed.base64) {
                      imageUrl = `data:image/jpeg;base64,${parsed.base64}`;
                    }
                  } catch {
                    // Check if answer_text itself is a URL or path
                    if (answer.answer_text?.startsWith('/uploads')) {
                      imageUrl = `https://luosurvey.mdtangkak.gov.my:8443${answer.answer_text}`;
                    } else if (answer.answer_text?.startsWith('http') || answer.answer_text?.startsWith('data:image')) {
                      imageUrl = answer.answer_text;
                    }
                  }
                }
                
                return (
                  <div key={answer.id} className="answer-item">
                    <p className="question-label">{answer.question_text || 'Soalan'}</p>
                    <p className="question-type">({answer.question_type})</p>
                    
                    {locationData ? (
                      <div className="location-container">
                        <div className="location-info">
                          <p><strong>📍 Koordinat:</strong></p>
                          <p>Latitude: {locationData.latitude}</p>
                          <p>Longitude: {locationData.longitude}</p>
                        </div>
                        <div className="map-container">
                          <iframe
                            width="100%"
                            height="300"
                            frameBorder="0"
                            src={`https://www.openstreetmap.org/export/embed.html?bbox=${locationData.longitude-0.01},${locationData.latitude-0.01},${locationData.longitude+0.01},${locationData.latitude+0.01}&layer=mapnik&marker=${locationData.latitude},${locationData.longitude}`}
                            style={{ border: 'none', borderRadius: '8px' }}
                          />
                          <a 
                            href={`https://www.google.com/maps?q=${locationData.latitude},${locationData.longitude}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="map-link"
                          >
                            🗺️ Buka di Google Maps
                          </a>
                        </div>
                      </div>
                    ) : imageUrl ? (
                      <div className="answer-image-container">
                        <img 
                          src={imageUrl} 
                          alt="Response" 
                          className="answer-image"
                          onError={(e) => {
                            console.error('Image load error:', imageUrl);
                            e.currentTarget.style.display = 'none';
                            const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                            if (fallback) {
                              fallback.style.display = 'block';
                              fallback.textContent = `Gambar tidak dapat dipaparkan: ${imageUrl}`;
                            }
                          }}
                        />
                        <p className="image-fallback" style={{ display: 'none', color: '#dc2626', fontSize: '14px' }}></p>
                      </div>
                    ) : (
                      <p className="answer-text">{displayText}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
