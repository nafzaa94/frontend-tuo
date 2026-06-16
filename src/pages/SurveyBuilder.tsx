import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { surveyAPI, questionAPI, inviteAPI } from '../api/client';
import { ChevronLeft, Plus, Trash2, Share2, Users } from 'lucide-react';
import Swal from 'sweetalert2';
import '../styles/survey-builder.css';
import api from '../api/client';

export default function SurveyBuilder() {
  const { surveyId } = useParams();
  const navigate = useNavigate();

  const [survey, setSurvey] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(!!surveyId);
  const [shareLink, setShareLink] = useState('');
  const [showShareModal, setShowShareModal] = useState(false);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [groups, setGroups] = useState<any[]>([]);
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [assignedGroups, setAssignedGroups] = useState<any[]>([]);

  useEffect(() => {
    if (surveyId) {
      fetchSurvey();
      fetchAssignedGroups();
    }
    fetchGroups();
  }, [surveyId]);

  const fetchGroups = async () => {
    try {
      const response = await api.get('/groups');
      setGroups(response.data);
    } catch (error) {
      console.error('Failed to fetch groups:', error);
    }
  };

  const fetchAssignedGroups = async () => {
    try {
      const response = await api.get(`/surveys/${surveyId}/groups`);
      setAssignedGroups(response.data);
      setSelectedGroups(response.data.map((g: any) => g.id));
    } catch (error) {
      console.error('Failed to fetch assigned groups:', error);
    }
  };

  const fetchSurvey = async () => {
    try {
      const response = await surveyAPI.getSurvey(surveyId!);
      setSurvey(response.data);
      setTitle(response.data.title);
      setDescription(response.data.description);
      setQuestions(response.data.questions);
    } catch (error) {
      console.error('Failed to fetch survey:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSurvey = async () => {
    try {
      if (surveyId) {
        await surveyAPI.updateSurvey(surveyId, { title, description });
        Swal.fire({
          icon: 'success',
          title: 'Berjaya!',
          text: 'Tugasan berjaya disimpan!',
          confirmButtonColor: '#1e3a8a',
          timer: 2000,
          showConfirmButton: false
        });
      } else {
        const response = await surveyAPI.createSurvey(title, description);
        setSurvey(response.data.survey);
        Swal.fire({
          icon: 'success',
          title: 'Berjaya!',
          text: 'Tugasan berjaya dicipta!',
          confirmButtonColor: '#1e3a8a',
          timer: 2000,
          showConfirmButton: false
        });
        navigate(`/survey/${response.data.surveyId}`);
      }
    } catch (error) {
      console.error('Failed to save survey:', error);
      Swal.fire({
        icon: 'error',
        title: 'Ralat!',
        text: 'Gagal menyimpan Tugasan. Sila cuba lagi.',
        confirmButtonColor: '#dc2626'
      });
    }
  };

  const handlePublish = async () => {
    if (!surveyId) return;
    
    // Check if groups are assigned
    if (assignedGroups.length === 0) {
      const result = await Swal.fire({
        icon: 'warning',
        title: 'Tiada Kumpulan Dipilih',
        text: 'Tugasan perlu diberikan kepada sekurang-kurangnya satu kumpulan sebelum diterbitkan. Urus kumpulan sekarang?',
        showCancelButton: true,
        confirmButtonText: 'Ya, Urus Kumpulan',
        cancelButtonText: 'Batal',
        confirmButtonColor: '#1e3a8a',
        cancelButtonColor: '#6b7280'
      });
      
      if (result.isConfirmed) {
        setShowGroupModal(true);
      }
      return;
    }
    
    const result = await Swal.fire({
      icon: 'question',
      title: 'Terbitkan Tugasan?',
      html: `Tugasan akan diterbitkan kepada <strong>${assignedGroups.length} kumpulan</strong>.<br/>Pengguna mudah alih boleh memuat turun Tugasan ini.`,
      showCancelButton: true,
      confirmButtonText: 'Ya, Terbitkan!',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#1e3a8a',
      cancelButtonColor: '#6b7280'
    });

    if (!result.isConfirmed) return;

    try {
      await surveyAPI.publishSurvey(surveyId);
      setSurvey({ ...survey, status: 'published' });
      
      Swal.fire({
        icon: 'success',
        title: 'Berjaya!',
        text: 'Tugasan telah diterbitkan!',
        confirmButtonColor: '#1e3a8a',
        timer: 2000,
        showConfirmButton: false
      });
      
      await fetchSurvey();
    } catch (error: any) {
      console.error('Failed to publish survey:', error);
      
      let errorMessage = 'Gagal menerbitkan Tugasan. Sila cuba lagi.';
      
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }
      
      Swal.fire({
        icon: 'error',
        title: 'Ralat!',
        text: errorMessage,
        confirmButtonColor: '#dc2626'
      });
    }
  };

  const handleAssignGroups = async () => {
    if (selectedGroups.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Tiada Kumpulan Dipilih',
        text: 'Sila pilih sekurang-kurangnya satu kumpulan.',
        confirmButtonColor: '#1e3a8a'
      });
      return;
    }

    try {
      await api.post(`/surveys/${surveyId}/assign-groups`, {
        groupIds: selectedGroups
      });

      setShowGroupModal(false);
      await fetchAssignedGroups();

      Swal.fire({
        icon: 'success',
        title: 'Berjaya!',
        text: `Tugasan telah dihantar kepada ${selectedGroups.length} kumpulan!`,
        confirmButtonColor: '#1e3a8a',
        timer: 3000
      });
    } catch (error) {
      console.error('Failed to assign groups:', error);
      Swal.fire({
        icon: 'error',
        title: 'Ralat!',
        text: 'Gagal menghantar tugasan kepada kumpulan.',
        confirmButtonColor: '#dc2626'
      });
    }
  };

  const handleToggleGroup = (groupId: string) => {
    setSelectedGroups(prev => 
      prev.includes(groupId) 
        ? prev.filter(id => id !== groupId)
        : [...prev, groupId]
    );
  };

  const handleAddQuestion = async () => {
    if (!surveyId) {
      Swal.fire({
        icon: 'warning',
        title: 'Simpan Tugasan Dahulu',
        text: 'Sila simpan Tugasan sebelum menambah soalan.',
        confirmButtonColor: '#1e3a8a'
      });
      return;
    }

    try {
      await questionAPI.addQuestion(surveyId, {
        question_text: 'New question',
        question_type: 'text',
        required: false,
      });
      await fetchSurvey();
      Swal.fire({
        icon: 'success',
        title: 'Berjaya!',
        text: 'Soalan berjaya ditambah!',
        confirmButtonColor: '#1e3a8a',
        timer: 1500,
        showConfirmButton: false
      });
    } catch (error) {
      console.error('Failed to add question:', error);
      Swal.fire({
        icon: 'error',
        title: 'Ralat!',
        text: 'Gagal menambah soalan. Sila cuba lagi.',
        confirmButtonColor: '#dc2626'
      });
    }
  };

  const handleUpdateQuestion = async (questionId: string, updates: any) => {
    try {
      await questionAPI.updateQuestion(questionId, updates);
      await fetchSurvey();
      Swal.fire({
        icon: 'success',
        title: 'Berjaya!',
        text: 'Soalan berjaya dikemaskini!',
        confirmButtonColor: '#1e3a8a',
        timer: 1500,
        showConfirmButton: false
      });
    } catch (error) {
      console.error('Failed to update question:', error);
      Swal.fire({
        icon: 'error',
        title: 'Ralat!',
        text: 'Gagal mengemaskini soalan. Sila cuba lagi.',
        confirmButtonColor: '#dc2626'
      });
    }
  };

  const handleDeleteQuestion = async (questionId: string) => {
    const result = await Swal.fire({
      icon: 'warning',
      title: 'Padam Soalan?',
      text: 'Tindakan ini tidak boleh dibatalkan.',
      showCancelButton: true,
      confirmButtonText: 'Ya, Padam',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#6b7280'
    });

    if (!result.isConfirmed) return;

    try {
      await questionAPI.deleteQuestion(questionId);
      setQuestions(questions.filter((q) => q.id !== questionId));
      Swal.fire({
        icon: 'success',
        title: 'Berjaya!',
        text: 'Soalan berjaya dipadam!',
        confirmButtonColor: '#1e3a8a',
        timer: 1500,
        showConfirmButton: false
      });
    } catch (error) {
      console.error('Failed to delete question:', error);
      Swal.fire({
        icon: 'error',
        title: 'Ralat!',
        text: 'Gagal memadam soalan. Sila cuba lagi.',
        confirmButtonColor: '#dc2626'
      });
    }
  };

  const handleCreateInvite = async () => {
    if (!surveyId) return;

    try {
      const response = await inviteAPI.createInvite(surveyId, {
        max_responses: null,
        expires_at: null,
      });
      setShareLink(response.data.shareLink);
      setShowShareModal(true);
    } catch (error) {
      console.error('Failed to create invite:', error);
    }
  };

  if (loading) return <div className="loading">Memuatkan...</div>;

  return (
    <div className="survey-builder">
      <div className="builder-header-actions">
        <h1 className="builder-title">{surveyId ? 'Edit Tugasan' : 'Cipta Tugasan Baharu'}</h1>
        <div className="header-actions">
          <button onClick={() => navigate('/surveys')} className="back-btn">
            <ChevronLeft size={18} />
            Kembali
          </button>
          <button onClick={handleSaveSurvey} className="btn btn-primary">
            Simpan
          </button>
          {surveyId && (
            <button onClick={() => setShowGroupModal(true)} className="btn btn-primary">
              <Users size={18} />
              Urus Kumpulan ({assignedGroups.length})
            </button>
          )}
          {surveyId && survey?.status === 'draft' && (
            <button onClick={handlePublish} className="btn btn-success">
              Terbitkan
            </button>
          )}
          {surveyId && survey?.status === 'published' && (
            <button onClick={handleCreateInvite} className="btn btn-info">
              <Share2 size={18} />
              Kongsi
            </button>
          )}
        </div>
      </div>

      <main className="builder-main">
        <div className="survey-editor">
          <div className="editor-section">
            <label>Tajuk Tugasan</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Masukkan tajuk Tugasan"
              className="editor-input"
            />
          </div>

          <div className="editor-section">
            <label>Penerangan Tugasan</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Masukkan penerangan Tugasan (pilihan)"
              className="editor-textarea"
            />
          </div>

          <div className="questions-section">
            <div className="section-header">
              <h2>Soalan</h2>
              {surveyId && (
                <button onClick={handleAddQuestion} className="btn btn-small">
                  <Plus size={16} />
                  Tambah Soalan
                </button>
              )}
            </div>

            {questions.length === 0 ? (
              <p className="empty-message">Tiada soalan lagi. Tambah satu untuk bermula!</p>
            ) : (
              questions.map((question: any, index: number) => (
                <QuestionCard
                  key={question.id}
                  question={question}
                  index={index + 1}
                  onUpdate={(updates) => handleUpdateQuestion(question.id, updates)}
                  onDelete={() => handleDeleteQuestion(question.id)}
                />
              ))
            )}
          </div>
        </div>
      </main>

      {showShareModal && (
        <div className="modal-overlay" onClick={() => setShowShareModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>Kongsi Tugasan</h2>
            <p>Kongsi pautan ini dengan responden:</p>
            <div className="share-link-box">
              <input type="text" value={shareLink} readOnly />
              <button
                onClick={() => {
                  navigator.clipboard.writeText(shareLink);
                  alert('Pautan disalin ke papan keratan!');
                }}
                className="btn btn-small"
              >
                Salin
              </button>
            </div>
            <button onClick={() => setShowShareModal(false)} className="btn btn-primary">
              Tutup
            </button>
          </div>
        </div>
      )}

      {showGroupModal && (
        <div className="modal-overlay" onClick={() => setShowGroupModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <h2>
              <Users size={24} style={{ marginRight: '10px' }} />
              Hantar Tugasan ke Kumpulan
            </h2>
            <p style={{ marginBottom: '20px', color: '#666' }}>
              Pilih kumpulan yang akan menerima tugasan ini. Semua ahli kumpulan akan dapat akses.
            </p>
            
            {groups.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
                <Users size={48} style={{ opacity: 0.3, marginBottom: '10px' }} />
                <p>Tiada kumpulan dijumpai. Sila cipta kumpulan terlebih dahulu.</p>
              </div>
            ) : (
              <div style={{ maxHeight: '400px', overflowY: 'auto', marginBottom: '20px' }}>
                {groups.map((group: any) => (
                  <div 
                    key={group.id} 
                    style={{
                      padding: '15px',
                      border: '2px solid #e5e7eb',
                      borderRadius: '8px',
                      marginBottom: '10px',
                      cursor: 'pointer',
                      backgroundColor: selectedGroups.includes(group.id) ? '#dbeafe' : 'white',
                      borderColor: selectedGroups.includes(group.id) ? '#3b82f6' : '#e5e7eb',
                      transition: 'all 0.2s'
                    }}
                    onClick={() => handleToggleGroup(group.id)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <input 
                        type="checkbox" 
                        checked={selectedGroups.includes(group.id)}
                        onChange={() => {}}
                        style={{ width: '18px', height: '18px' }}
                      />
                      <div style={{ flex: 1 }}>
                        <strong style={{ fontSize: '16px', display: 'block', marginBottom: '5px' }}>
                          {group.name}
                        </strong>
                        <small style={{ color: '#666' }}>
                          {group.pejabat} • {group.member_count} Ahli
                        </small>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button onClick={() => setShowGroupModal(false)} className="btn btn-secondary">
                Batal
              </button>
              <button onClick={handleAssignGroups} className="btn btn-primary" disabled={selectedGroups.length === 0}>
                Hantar ke {selectedGroups.length} Kumpulan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function QuestionCard({
  question,
  index,
  onUpdate,
  onDelete,
}: {
  question: any;
  index: number;
  onUpdate: (updates: any) => void;
  onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(question.question_text);
  const [alias, setAlias] = useState(question.alias || '');
  const [type, setType] = useState(question.question_type);
  const [required, setRequired] = useState(question.required);
  const [optionsList, setOptionsList] = useState<string[]>(() => {
    if (!question.options) return [];
    if (typeof question.options === 'string') {
      return question.options.split('\n').filter((o: string) => o.trim());
    }
    return [];
  });

  const handleSave = () => {
    onUpdate({
      question_text: text,
      alias: alias || null,
      question_type: type,
      required,
      options: optionsList.join('\n') || null,
    });
    setEditing(false);
  };

  const needsOptions = type === 'multiple-choice' || type === 'select' || type === 'checkbox';

  const addOption = () => {
    setOptionsList([...optionsList, '']);
  };

  const updateOption = (index: number, value: string) => {
    const newOptions = [...optionsList];
    newOptions[index] = value;
    setOptionsList(newOptions);
  };

  const removeOption = (index: number) => {
    const newOptions = optionsList.filter((_, i) => i !== index);
    setOptionsList(newOptions);
  };

  return (
    <div className="question-card">
      <div className="question-header">
        <span className="question-number">{index}</span>
        {!editing ? (
          <p className="question-text">{question.question_text}</p>
        ) : (
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="question-input"
          />
        )}
      </div>

      {editing && (
        <div className="question-editor">
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-navy)' }}>
              Nama Pendek / Alias (Optional)
            </label>
            <input
              type="text"
              value={alias}
              onChange={(e) => setAlias(e.target.value)}
              placeholder="Cth: Tempoh Kerja"
              className="question-input"
              style={{ fontSize: '0.875rem' }}
            />
            <small style={{ display: 'block', marginTop: '0.25rem', color: '#6b7280', fontSize: '0.75rem' }}>
              Nama pendek untuk header table responses. Jika kosong, guna soalan penuh.
            </small>
          </div>

          <select value={type} onChange={(e) => setType(e.target.value)} className="editor-select">
            <option value="text">Teks (Teks Pendek)</option>
            <option value="textarea">Teks Panjang (Teks Panjang)</option>
            <option value="multiple-choice">Pilihan Berganda</option>
            <option value="rating">Penilaian (1-5 Bintang)</option>
            <option value="checkbox">Kotak Semak</option>
            <option value="select">Pilihan (Dropdown)</option>
            <option value="map">Peta (Lokasi)</option>
            <option value="image">Gambar (Upload Gambar)</option>
          </select>

          {needsOptions && (
            <div className="options-section">
              <label>Pilihan:</label>
              {optionsList.map((option, idx) => (
                <div key={idx} className="option-item">
                  <input
                    type="text"
                    value={option}
                    onChange={(e) => updateOption(idx, e.target.value)}
                    placeholder={`Pilihan ${idx + 1}`}
                    className="option-input"
                  />
                  <button
                    type="button"
                    onClick={() => removeOption(idx)}
                    className="remove-option-btn"
                    title="Buang"
                  >
                    ✕
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={addOption}
                className="add-option-btn"
              >
                + Tambah Pilihan
              </button>
            </div>
          )}

          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={required}
              onChange={(e) => setRequired(e.target.checked)}
            />
            Wajib
          </label>

          <div className="button-group">
            <button onClick={handleSave} className="btn btn-small btn-success">
              Simpan
            </button>
            <button onClick={() => setEditing(false)} className="btn btn-small">
              Batal
            </button>
          </div>
        </div>
      )}

      <div className="question-footer">
        {!editing && (
          <>
            <small>{type}</small>
            {required && <small className="required-badge">Wajib</small>}
          </>
        )}
        <div className="question-actions">
          {!editing && (
            <button onClick={() => setEditing(true)} className="action-btn">
              Ubah
            </button>
          )}
          <button onClick={onDelete} className="action-btn delete">
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
