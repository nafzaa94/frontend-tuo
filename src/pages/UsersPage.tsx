import { useState, useEffect } from 'react';
import { userAPI } from '../api/client';
import { Plus, Edit2, Trash2, X, Shield, Mail, User as UserIcon, Lock, Users, Search, Eye, EyeOff } from 'lucide-react';
import Swal from 'sweetalert2';
import '../styles/dashboard.css';
import api from '../api/client';
import { useAuthStore } from '../store/authStore';

interface MobileUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  jawatan: string | null;
  role: string;
  is_active: boolean;
  created_at: string;
  last_login: string | null;
}

interface AdminUser {
  id: string;
  username: string;
  email: string;
  pejabat?: string;
  role: 'ADMIN' | 'SUPERADMIN';
  is_active: boolean;
  created_at: string;
}

interface Group {
  id: string;
  name: string;
  pejabat: string;
  description?: string;
  created_by: string;
  created_by_name?: string;
  member_count: string;
  created_at: string;
  updated_at: string;
}

type User = MobileUser | AdminUser;

export default function UsersPage() {
  const isSuperAdmin = useAuthStore((s) => s.isSuperAdmin);
  const admin = useAuthStore((s) => s.admin);
  const [activeTab, setActiveTab] = useState<'mobile' | 'admin' | 'groups'>('admin');
  const [mobileUsers, setMobileUsers] = useState<MobileUser[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editingGroup, setEditingGroup] = useState<Group | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  // Pagination states
  const [adminPage, setAdminPage] = useState(1);
  const [mobilePage, setMobilePage] = useState(1);
  const [groupPage, setGroupPage] = useState(1);
  const itemsPerPage = 5;
  
  // Form state
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    jawatan: '',
    pejabat: '',
    role: 'admin' as 'admin' | 'superadmin',
  });

  // Group form state
  const [groupFormData, setGroupFormData] = useState({
    name: '',
    pejabat: '',
    description: '',
  });

  useEffect(() => {
    fetchAllUsers();
  }, []);

  const fetchAllUsers = async () => {
    setLoading(true);
    try {
      // Fetch both admin and mobile users
      const [adminResponse, mobileResponse, groupsResponse] = await Promise.all([
        api.get('/users'),
        userAPI.getUsers(),
        api.get('/groups')
      ]);
      
      let filteredMobileUsers = mobileResponse.data;
      
      // Filter mobile users for regular ADMIN (show only users in their pejabat's groups)
      if (!isSuperAdmin && admin?.id) {
        const userIdsSet = new Set<string>();
        
        // Get group members from groups in admin's pejabat
        try {
          // Get group IDs (already filtered by pejabat from backend)
          const adminGroupIds = groupsResponse.data.map((g: any) => g.id);
          
          // Fetch group members for admin's groups
          if (adminGroupIds.length > 0) {
            const groupMembersPromises = adminGroupIds.map((groupId: string) =>
              api.get(`/groups/${groupId}`)
            );
            const groupMembersResults = await Promise.all(groupMembersPromises);
            
            // Add all group members to the set
            groupMembersResults.forEach((result: any) => {
              if (result.data.members) {
                result.data.members.forEach((member: any) => {
                  userIdsSet.add(member.id);
                });
              }
            });
          }
          
          filteredMobileUsers = mobileResponse.data.filter((u: any) => userIdsSet.has(u.id));
        } catch (error) {
          console.error('Failed to fetch group members:', error);
        }
      }
      
      setAdminUsers(adminResponse.data);
      setMobileUsers(filteredMobileUsers);
      setGroups(groupsResponse.data);
    } catch (error) {
      console.error('Failed to fetch users:', error);
      Swal.fire({
        icon: 'error',
        title: 'Ralat',
        text: 'Gagal memuatkan senarai pengguna',
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    // Refresh current tab data
    try {
      if (activeTab === 'mobile') {
        const response = await userAPI.getUsers();
        setMobileUsers(response.data);
      } else if (activeTab === 'groups') {
        const response = await api.get('/groups');
        setGroups(response.data);
      } else {
        const response = await api.get('/users');
        setAdminUsers(response.data);
      }
    } catch (error) {
      console.error('Failed to fetch users:', error);
    }
  };

  // Search and pagination logic
  const currentPage = activeTab === 'mobile' ? mobilePage : activeTab === 'groups' ? groupPage : adminPage;
  const setCurrentPage = activeTab === 'mobile' ? setMobilePage : activeTab === 'groups' ? setGroupPage : setAdminPage;
  const allUsers = activeTab === 'mobile' ? mobileUsers : activeTab === 'groups' ? groups : adminUsers;
  
  // Filter users based on search query
  const filteredUsers = allUsers.filter((user) => {
    if (searchQuery.trim() === '') return true;
    const query = searchQuery.toLowerCase();
    
    if (activeTab === 'mobile') {
      const mobileUser = user as MobileUser;
      return (
        mobileUser.name.toLowerCase().includes(query) ||
        mobileUser.email.toLowerCase().includes(query) ||
        mobileUser.phone?.toLowerCase().includes(query) ||
        mobileUser.jawatan?.toLowerCase().includes(query)
      );
    } else if (activeTab === 'groups') {
      const group = user as Group;
      return (
        group.name.toLowerCase().includes(query) ||
        group.pejabat.toLowerCase().includes(query) ||
        group.description?.toLowerCase().includes(query)
      );
    } else {
      const adminUser = user as AdminUser;
      return (
        adminUser.username.toLowerCase().includes(query) ||
        adminUser.email.toLowerCase().includes(query) ||
        adminUser.pejabat?.toLowerCase().includes(query)
      );
    }
  });
  
  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentUsers = filteredUsers.slice(startIndex, endIndex);

  const handleOpenModal = (user?: User) => {
    if (user) {
      setEditingUser(user);
      if (activeTab === 'mobile') {
        const mobileUser = user as MobileUser;
        setFormData({
          name: mobileUser.name,
          email: mobileUser.email,
          password: '',
          phone: mobileUser.phone || '',
          jawatan: mobileUser.jawatan || '',
          pejabat: '',
          role: 'admin',
        });
      } else {
        const adminUser = user as AdminUser;
        setFormData({
          name: adminUser.username,
          email: adminUser.email,
          password: '',
          phone: '',
          jawatan: '',
          pejabat: adminUser.pejabat || '',
          role: adminUser.role === 'SUPERADMIN' ? 'superadmin' : 'admin',
        });
      }
    } else {
      setEditingUser(null);
      setFormData({
        name: '',
        email: '',
        password: '',
        phone: '',
        jawatan: '',
        pejabat: '',
        role: 'admin',
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingUser(null);
    setEditingGroup(null);
    setShowPassword(false);
    setFormData({
      name: '',
      email: '',
      password: '',
      phone: '',
      jawatan: '',
      pejabat: '',
      role: 'admin',
    });
    setGroupFormData({
      name: '',
      pejabat: '',
      description: '',
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      if (activeTab === 'mobile') {
        if (editingUser) {
          // Update mobile user
          const updateData: any = {
            name: formData.name,
            email: formData.email,
            phone: formData.phone || null,
            jawatan: formData.jawatan || null,
          };
          if (formData.password) {
            updateData.password = formData.password;
          }
          
          await userAPI.updateUser(editingUser.id, updateData);
        } else {
          // Create new mobile user
          await userAPI.createUser(formData);
        }
      } else {
        if (editingUser) {
          // Update admin
          const updateData: any = {
            username: formData.name,
            email: formData.email,
            role: formData.role.toUpperCase(),
            pejabat: formData.pejabat || null,
          };
          if (formData.password) {
            updateData.password = formData.password;
          }
          
          await api.put(`/users/${editingUser.id}`, updateData);
        } else {
          // Create new admin
          await api.post('/users', {
            username: formData.name,
            email: formData.email,
            password: formData.password,
            role: formData.role.toUpperCase(),
            pejabat: formData.pejabat || null,
          });
        }
      }
      
      Swal.fire({
        icon: 'success',
        title: 'Berjaya',
        text: editingUser ? 'Pengguna berjaya dikemaskini' : 'Pengguna baharu berjaya ditambah',
        timer: 2000,
        showConfirmButton: false,
      });
      
      handleCloseModal();
      fetchUsers();
    } catch (error: any) {
      console.error('Failed to save user:', error);
      Swal.fire({
        icon: 'error',
        title: 'Ralat',
        text: error.response?.data?.message || 'Gagal menyimpan pengguna',
      });
    }
  };

  const handleToggleStatus = async (userId: string, userName: string, currentStatus: boolean, userType: 'mobile' | 'admin') => {
    const action = currentStatus ? 'tidak aktif' : 'aktif';
    const result = await Swal.fire({
      icon: 'warning',
      title: `${currentStatus ? 'Tidak Aktifkan' : 'Aktifkan'} Pengguna?`,
      text: `Adakah anda pasti mahu ${action}kan pengguna "${userName}"?`,
      showCancelButton: true,
      confirmButtonColor: currentStatus ? '#dc2626' : '#16a34a',
      cancelButtonColor: '#6b7280',
      confirmButtonText: `Ya, ${currentStatus ? 'Tidak Aktif' : 'Aktif'}kan`,
      cancelButtonText: 'Batal',
    });

    if (result.isConfirmed) {
      try {
        if (userType === 'mobile') {
          await api.patch(`/mobile/users/${userId}/toggle-status`);
        } else {
          await api.patch(`/users/${userId}/toggle-status`);
        }
        
        Swal.fire({
          icon: 'success',
          title: 'Berjaya',
          text: `Pengguna berjaya di${action}kan`,
          timer: 2000,
          showConfirmButton: false,
        });
        
        fetchUsers();
      } catch (error: any) {
        console.error('Failed to toggle user status:', error);
        Swal.fire({
          icon: 'error',
          title: 'Ralat',
          text: error.response?.data?.message || `Gagal ${action}kan pengguna`,
        });
      }
    }
  };

  const handleDelete = async (userId: string, name: string) => {
    const result = await Swal.fire({
      icon: 'warning',
      title: 'Padam Pengguna?',
      text: `Adakah anda pasti mahu memadam pengguna "${name}"?`,
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Ya, Padam',
      cancelButtonText: 'Batal',
    });

    if (result.isConfirmed) {
      try {
        if (activeTab === 'mobile') {
          await userAPI.deleteUser(userId);
        } else {
          await api.delete(`/users/${userId}`);
        }
        
        Swal.fire({
          icon: 'success',
          title: 'Berjaya',
          text: 'Pengguna berjaya dipadam',
          timer: 2000,
          showConfirmButton: false,
        });
        
        fetchUsers();
      } catch (error: any) {
        console.error('Failed to delete user:', error);
        Swal.fire({
          icon: 'error',
          title: 'Ralat',
          text: error.response?.data?.message || 'Gagal memadam pengguna',
        });
      }
    }
  };

  const handleOpenGroupModal = (group?: Group) => {
    if (group) {
      setEditingGroup(group);
      setGroupFormData({
        name: group.name,
        pejabat: group.pejabat,
        description: group.description || '',
      });
    } else {
      setEditingGroup(null);
      setGroupFormData({
        name: '',
        pejabat: '',
        description: '',
      });
    }
    setShowModal(true);
  };

  const handleGroupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      if (editingGroup) {
        // Update group
        await api.put(`/groups/${editingGroup.id}`, groupFormData);
      } else {
        // Create new group
        await api.post('/groups', groupFormData);
      }
      
      Swal.fire({
        icon: 'success',
        title: 'Berjaya',
        text: editingGroup ? 'Kumpulan berjaya dikemaskini' : 'Kumpulan baharu berjaya ditambah',
        timer: 2000,
        showConfirmButton: false,
      });
      
      handleCloseModal();
      fetchUsers();
    } catch (error: any) {
      console.error('Failed to save group:', error);
      Swal.fire({
        icon: 'error',
        title: 'Ralat',
        text: error.response?.data?.message || 'Gagal menyimpan kumpulan',
      });
    }
  };

  const handleDeleteGroup = async (groupId: string, name: string) => {
    const result = await Swal.fire({
      icon: 'warning',
      title: 'Padam Kumpulan?',
      text: `Adakah anda pasti mahu memadam kumpulan "${name}"?`,
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Ya, Padam',
      cancelButtonText: 'Batal',
    });

    if (result.isConfirmed) {
      try {
        await api.delete(`/groups/${groupId}`);
        
        Swal.fire({
          icon: 'success',
          title: 'Berjaya',
          text: 'Kumpulan berjaya dipadam',
          timer: 2000,
          showConfirmButton: false,
        });
        
        fetchUsers();
      } catch (error: any) {
        console.error('Failed to delete group:', error);
        Swal.fire({
          icon: 'error',
          title: 'Ralat',
          text: error.response?.data?.message || 'Gagal memadam kumpulan',
        });
      }
    }
  };

  const handleViewGroupMembers = async (groupId: string) => {
    try {
      const response = await api.get(`/groups/${groupId}`);
      setSelectedGroup(response.data);
      setShowMembersModal(true);
    } catch (error: any) {
      console.error('Failed to fetch group members:', error);
      Swal.fire({
        icon: 'error',
        title: 'Ralat',
        text: 'Gagal memuatkan ahli kumpulan',
      });
    }
  };

  return (
    <div className="users-page">
      <div className="users-header-fixed">
        {/* Tabs */}
        <div className="users-tabs">
          <button
            className={`tab-btn ${activeTab === 'admin' ? 'active' : ''}`}
            onClick={() => setActiveTab('admin')}
          >
            <Shield size={18} />
            Pentadbir ({adminUsers.length})
          </button>
          <button
            className={`tab-btn ${activeTab === 'mobile' ? 'active' : ''}`}
            onClick={() => setActiveTab('mobile')}
          >
            <Users size={18} />
            Pengguna ({mobileUsers.length})
          </button>
          <button
            className={`tab-btn ${activeTab === 'groups' ? 'active' : ''}`}
            onClick={() => setActiveTab('groups')}
          >
            <Users size={18} />
            Kumpulan ({groups.length})
          </button>
        </div>

        {/* Search and Add Button */}
        <div className="users-actions">
          <div className="search-box">
            <Search size={18} />
            <input
              type="text"
              placeholder="Cari pengguna..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
          </div>
          {activeTab !== 'groups' && (
            <button
              onClick={() => handleOpenModal()}
              className="btn btn-primary"
              title={`Tambah ${activeTab === 'mobile' ? 'Pengguna' : 'Pentadbir'} Baharu`}
            >
              <Plus size={18} />
              Tambah
            </button>
          )}
        </div>
      </div>

      <main className="dashboard-main">

        {/* Users Table */}
        {loading ? (
          <div className="loading">Memuatkan pengguna...</div>
        ) : currentUsers.length === 0 ? (
          <div className="empty-state">
            <h2>Tiada pengguna lagi</h2>
            <p>Tambah pengguna pertama untuk bermula</p>
          </div>
        ) : (
          <div className="users-table-container">
            <table className="users-table">
              <thead>
                <tr>
                  <th>Nama</th>
                  {activeTab !== 'groups' && <th>E-mel</th>}
                  {activeTab === 'mobile' && (
                    <>
                      <th>Telefon</th>
                      <th>Jabatan</th>
                      <th>Status</th>
                    </>
                  )}
                  {activeTab === 'admin' && (
                    <>
                      <th>Pejabat</th>
                      <th>Peranan</th>
                      <th>Status</th>
                      <th>Tarikh Cipta</th>
                    </>
                  )}
                  {activeTab === 'groups' && (
                    <>
                      <th>Pejabat</th>
                      <th>Bil. Ahli</th>
                      <th>Tarikh Cipta</th>
                    </>
                  )}
                  <th>Tindakan</th>
                </tr>
              </thead>
              <tbody>
                {currentUsers.map((user) => {
                  if (activeTab === 'mobile') {
                    const mobileUser = user as MobileUser;
                    return (
                      <tr key={user.id}>
                        <td>
                          <div className="user-cell">
                            <UserIcon size={18} />
                            <span>{mobileUser.name}</span>
                          </div>
                        </td>
                        <td>
                          <div className="user-cell">
                            <Mail size={16} />
                            <span>{mobileUser.email}</span>
                          </div>
                        </td>
                        <td>{mobileUser.phone || '-'}</td>
                        <td>{mobileUser.jawatan || '-'}</td>
                        <td>
                          <span className={`status-badge ${mobileUser.is_active ? 'active' : 'inactive'}`}>
                            {mobileUser.is_active ? '✓ Aktif' : '✕ Tidak Aktif'}
                          </span>
                        </td>
                        <td>
                          <div className="table-actions">
                            <button
                              onClick={() => handleToggleStatus(mobileUser.id, mobileUser.name, mobileUser.is_active, 'mobile')}
                              className={`action-btn ${mobileUser.is_active ? 'deactivate' : 'activate'}`}
                              title={mobileUser.is_active ? 'Tidak Aktifkan' : 'Aktifkan'}
                            >
                              {mobileUser.is_active ? '🔒' : '🔓'}
                            </button>
                            <button
                              onClick={() => handleOpenModal(mobileUser)}
                              className="action-btn"
                              title="Ubah"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button
                              onClick={() => handleDelete(mobileUser.id, mobileUser.name)}
                              className="action-btn delete"
                              title="Padam"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  } else if (activeTab === 'groups') {
                    const group = user as Group;
                    return (
                      <tr key={user.id}>
                        <td>
                          <div className="user-cell">
                            <Users size={18} />
                            <span>{group.name}</span>
                          </div>
                        </td>
                        <td>{group.pejabat}</td>
                        <td>
                          <span className="role-badge badge-admin">
                            <Users size={14} />
                            {group.member_count} Ahli
                          </span>
                        </td>
                        <td>{new Date(group.created_at).toLocaleDateString('ms-MY')}</td>
                        <td>
                          <div className="table-actions">
                            <button
                              onClick={() => handleViewGroupMembers(group.id)}
                              className="action-btn"
                              title="Lihat Ahli"
                              style={{ backgroundColor: '#3b82f6' }}
                            >
                              <Users size={16} />
                            </button>
                            <button
                              onClick={() => handleOpenGroupModal(group)}
                              className="action-btn"
                              title="Ubah"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button
                              onClick={() => handleDeleteGroup(group.id, group.name)}
                              className="action-btn delete"
                              title="Padam"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  } else {
                    const adminUser = user as AdminUser;
                    return (
                      <tr key={user.id}>
                        <td>
                          <div className="user-cell">
                            <UserIcon size={18} />
                            <span>{adminUser.username}</span>
                          </div>
                        </td>
                        <td>
                          <div className="user-cell">
                            <Mail size={16} />
                            <span>{adminUser.email}</span>
                          </div>
                        </td>
                        <td>{adminUser.pejabat || '-'}</td>
                        <td>
                          <span className={`role-badge ${adminUser.role === 'SUPERADMIN' ? 'superadmin' : 'admin'}`}>
                            <Shield size={14} />
                            {adminUser.role === 'SUPERADMIN' ? 'Pentadbir Sistem' : 'Pentadbir Tugasan'}
                          </span>
                        </td>
                        <td>
                          <span className={`status-badge ${adminUser.is_active ? 'active' : 'inactive'}`}>
                            {adminUser.is_active ? '✓ Aktif' : '✕ Tidak Aktif'}
                          </span>
                        </td>
                        <td>{new Date(adminUser.created_at).toLocaleDateString('ms-MY')}</td>
                        <td>
                          <div className="table-actions">
                            {isSuperAdmin() && (
                              <button
                                onClick={() => handleToggleStatus(adminUser.id, adminUser.username, adminUser.is_active, 'admin')}
                                className={`action-btn ${adminUser.is_active ? 'deactivate' : 'activate'}`}
                                title={adminUser.is_active ? 'Tidak Aktifkan' : 'Aktifkan'}
                              >
                                {adminUser.is_active ? '🔒' : '🔓'}
                              </button>
                            )}
                            <button
                              onClick={() => handleOpenModal(adminUser)}
                              className="action-btn"
                              title="Ubah"
                            >
                              <Edit2 size={16} />
                            </button>
                            {isSuperAdmin() && (
                              <button
                                onClick={() => handleDelete(adminUser.id, adminUser.username)}
                                className="action-btn delete"
                                title="Padam"
                              >
                                <Trash2 size={16} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  }
                })}
              </tbody>
            </table>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  className="pagination-btn"
                  onClick={() => setCurrentPage(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  Sebelum
                </button>
                
                <div className="pagination-info">
                  Halaman {currentPage} dari {totalPages} ({filteredUsers.length} {searchQuery ? 'hasil' : 'pengguna'})
                </div>
                
                <button
                  className="pagination-btn"
                  onClick={() => setCurrentPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                >
                  Seterusnya
                </button>
              </div>
            )}
          </div>
        )}

        {/* Modal */}
        {showModal && activeTab !== 'groups' && (
          <div className="modal-overlay" onClick={handleCloseModal}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '800px', width: '95%' }}>
              <div className="modal-header">
                <h3>
                  {editingUser ? 'Ubah ' : 'Tambah '}
                  {activeTab === 'mobile' ? 'Pengguna' : 'Pentadbir'}
                  {!editingUser && ' Baharu'}
                </h3>
                <button onClick={handleCloseModal} className="modal-close">
                  <X size={24} />
                </button>
              </div>
              
              <form onSubmit={handleSubmit} className="modal-form">
                <div className="form-group">
                  <label htmlFor="name">
                    <UserIcon size={18} />
                    {activeTab === 'mobile' ? 'Nama Penuh' : 'Nama Pengguna'}
                  </label>
                  <input
                    type="text"
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: activeTab === 'mobile' ? e.target.value.toUpperCase() : e.target.value })}
                    required
                    placeholder={activeTab === 'mobile' ? 'Masukkan nama penuh' : 'Masukkan nama pengguna'}
                    style={activeTab === 'mobile' ? { textTransform: 'uppercase' } : {}}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="email">
                    <Mail size={18} />
                    E-mel
                  </label>
                  <input
                    type="email"
                    id="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                    placeholder="contoh@email.com"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="password">
                    <Lock size={18} />
                    Kata Laluan {editingUser && '(Kosongkan jika tidak mahu ubah)'}
                  </label>
                  <div className="password-input-container">
                    <input
                      type={showPassword ? "text" : "password"}
                      id="password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      required={!editingUser}
                      placeholder="Minimum 6 aksara"
                      minLength={6}
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowPassword(!showPassword)}
                      title={showPassword ? 'Sembunyikan kata laluan' : 'Tunjukkan kata laluan'}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                {activeTab === 'mobile' && (
                  <>
                    <div className="form-group">
                      <label htmlFor="phone">
                        <UserIcon size={18} />
                        No. Telefon
                      </label>
                      <input
                        type="tel"
                        id="phone"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="01XXXXXXXX"
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="jawatan">
                        <Shield size={18} />
                        Jabatan
                      </label>
                      <select
                        id="jawatan"
                        value={formData.jawatan}
                        onChange={(e) => setFormData({ ...formData, jawatan: e.target.value })}
                      >
                        <option value="">Pilih Jabatan</option>
                        <option value="JABATAN KHIDMAT PENGURUSAN">JABATAN KHIDMAT PENGURUSAN</option>
                        <option value="JABATAN PENILAIAN DAN PENGURUSAN HARTA">JABATAN PENILAIAN DAN PENGURUSAN HARTA</option>
                        <option value="JABATAN KEWANGAN">JABATAN KEWANGAN</option>
                        <option value="JABATAN PELESENAN DAN PENGUATKUASAAN">JABATAN PELESENAN DAN PENGUATKUASAAN</option>
                        <option value="JABATAN KEJURUTERAAN">JABATAN KEJURUTERAAN</option>
                        <option value="JABATAN PERANCANGAN BANDAR DAN LANDSKAP">JABATAN PERANCANGAN BANDAR DAN LANDSKAP</option>
                        <option value="JABATAN PEMBANGUNAN MASYARAKAT">JABATAN PEMBANGUNAN MASYARAKAT</option>
                        <option value="JABATAN PERBANDARAN DAN KESIHATAN AWAM">JABATAN PERBANDARAN DAN KESIHATAN AWAM</option>
                        <option value="UNIT PUSAT SEHENTI (OSC)">UNIT PUSAT SEHENTI (OSC)</option>
                        <option value="UNIT UNDANG-UNDANG">UNIT UNDANG-UNDANG</option>
                        <option value="UNIT PERHUBUNGAN AWAM DAN KORPORAT">UNIT PERHUBUNGAN AWAM DAN KORPORAT</option>
                        <option value="UNIT AUDIT DALAM">UNIT AUDIT DALAM</option>
                      </select>
                    </div>
                  </>
                )}

                {activeTab === 'admin' && (
                  <div className="form-group">
                    <label htmlFor="jabatan">
                      <Shield size={18} />
                      Jabatan
                    </label>
                    <select
                      id="pejabat"
                      value={formData.pejabat}
                      onChange={(e) => setFormData({ ...formData, pejabat: e.target.value })}
                    >
                      <option value="">Pilih Jabatan</option>
                      <option value="JABATAN KHIDMAT PENGURUSAN">JABATAN KHIDMAT PENGURUSAN</option>
                      <option value="JABATAN PENILAIAN DAN PENGURUSAN HARTA">JABATAN PENILAIAN DAN PENGURUSAN HARTA</option>
                      <option value="JABATAN KEWANGAN">JABATAN KEWANGAN</option>
                      <option value="JABATAN PELESENAN DAN PENGUATKUASAAN">JABATAN PELESENAN DAN PENGUATKUASAAN</option>
                      <option value="JABATAN KEJURUTERAAN">JABATAN KEJURUTERAAN</option>
                      <option value="JABATAN PERANCANGAN BANDAR DAN LANDSKAP">JABATAN PERANCANGAN BANDAR DAN LANDSKAP</option>
                      <option value="JABATAN PEMBANGUNAN MASYARAKAT">JABATAN PEMBANGUNAN MASYARAKAT</option>
                      <option value="JABATAN PERBANDARAN DAN KESIHATAN AWAM">JABATAN PERBANDARAN DAN KESIHATAN AWAM</option>
                      <option value="UNIT PUSAT SEHENTI (OSC)">UNIT PUSAT SEHENTI (OSC)</option>
                      <option value="UNIT UNDANG-UNDANG">UNIT UNDANG-UNDANG</option>
                      <option value="UNIT PERHUBUNGAN AWAM DAN KORPORAT">UNIT PERHUBUNGAN AWAM DAN KORPORAT</option>
                      <option value="UNIT AUDIT DALAM">UNIT AUDIT DALAM</option>
                    </select>
                  </div>
                )}

                {activeTab === 'admin' && isSuperAdmin() && (
                  <div className="form-group">
                    <label htmlFor="role">
                      <Shield size={18} />
                      Peranan
                    </label>
                    <select
                      id="role"
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value as 'admin' | 'superadmin' })}
                      required
                    >
                      <option value="admin">Pentadbir Tugasan</option>
                      <option value="superadmin">Pentadbir Sistem</option>
                    </select>
                  </div>
                )}

                <div className="modal-actions">
                  <button type="button" onClick={handleCloseModal} className="btn btn-secondary">
                    Batal
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {editingUser ? 'Kemaskini' : 'Tambah'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Group Modal */}
        {showModal && activeTab === 'groups' && (
          <div className="modal-overlay" onClick={handleCloseModal}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px', width: '95%' }}>
              <div className="modal-header">
                <h3>
                  {editingGroup ? 'Ubah ' : 'Tambah '}
                  Kumpulan
                  {!editingGroup && ' Baharu'}
                </h3>
                <button onClick={handleCloseModal} className="modal-close">
                  <X size={24} />
                </button>
              </div>
              
              <form onSubmit={handleGroupSubmit} className="modal-form">
                <div className="form-group">
                  <label htmlFor="groupName">
                    <Users size={18} />
                    Nama Kumpulan
                  </label>
                  <input
                    type="text"
                    id="groupName"
                    value={groupFormData.name}
                    onChange={(e) => setGroupFormData({ ...groupFormData, name: e.target.value })}
                    required
                    placeholder="Masukkan nama kumpulan"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="groupPejabat">
                    <Shield size={18} />
                    Pejabat
                  </label>
                  <select
                    id="groupPejabat"
                    value={groupFormData.pejabat}
                    onChange={(e) => setGroupFormData({ ...groupFormData, pejabat: e.target.value })}
                    required
                  >
                    <option value="">Pilih Pejabat</option>
                    <option value="JABATAN KHIDMAT PENGURUSAN">JABATAN KHIDMAT PENGURUSAN</option>
                    <option value="JABATAN PENILAIAN DAN PENGURUSAN HARTA">JABATAN PENILAIAN DAN PENGURUSAN HARTA</option>
                    <option value="JABATAN KEWANGAN">JABATAN KEWANGAN</option>
                    <option value="JABATAN PELESENAN DAN PENGUATKUASAAN">JABATAN PELESENAN DAN PENGUATKUASAAN</option>
                    <option value="JABATAN KEJURUTERAAN">JABATAN KEJURUTERAAN</option>
                    <option value="JABATAN PERANCANGAN BANDAR DAN LANDSKAP">JABATAN PERANCANGAN BANDAR DAN LANDSKAP</option>
                    <option value="JABATAN PEMBANGUNAN MASYARAKAT">JABATAN PEMBANGUNAN MASYARAKAT</option>
                    <option value="JABATAN PERBANDARAN DAN KESIHATAN AWAM">JABATAN PERBANDARAN DAN KESIHATAN AWAM</option>
                    <option value="UNIT PUSAT SEHENTI (OSC)">UNIT PUSAT SEHENTI (OSC)</option>
                    <option value="UNIT UNDANG-UNDANG">UNIT UNDANG-UNDANG</option>
                    <option value="UNIT PERHUBUNGAN AWAM DAN KORPORAT">UNIT PERHUBUNGAN AWAM DAN KORPORAT</option>
                    <option value="UNIT AUDIT DALAM">UNIT AUDIT DALAM</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="groupDescription">
                    <UserIcon size={18} />
                    Keterangan (Opsional)
                  </label>
                  <textarea
                    id="groupDescription"
                    value={groupFormData.description}
                    onChange={(e) => setGroupFormData({ ...groupFormData, description: e.target.value })}
                    placeholder="Masukkan keterangan kumpulan"
                    rows={3}
                    style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                  />
                </div>

                <div className="modal-actions">
                  <button type="button" onClick={handleCloseModal} className="btn btn-secondary">
                    Batal
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {editingGroup ? 'Kemaskini' : 'Tambah'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Members Modal */}
        {showMembersModal && selectedGroup && (
          <div className="modal-overlay" onClick={() => setShowMembersModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '70vw', width: '95%' }}>
              <div className="modal-header">
                <h3>
                  <Users size={24} />
                  Ahli Kumpulan: {selectedGroup.name}
                </h3>
                <button onClick={() => setShowMembersModal(false)} className="modal-close">
                  <X size={24} />
                </button>
              </div>
              
              <div style={{ padding: '20px' }}>
                <div style={{ marginBottom: '15px', padding: '10px', backgroundColor: '#f3f4f6', borderRadius: '8px' }}>
                  <strong>Pejabat:</strong> {selectedGroup.pejabat}
                  {selectedGroup.description && (
                    <div style={{ marginTop: '5px' }}>
                      <strong>Keterangan:</strong> {selectedGroup.description}
                    </div>
                  )}
                </div>

                {selectedGroup.members && selectedGroup.members.length > 0 ? (
                  <div>
                    <h4 style={{ marginBottom: '15px', color: '#374151' }}>
                      Senarai Ahli ({selectedGroup.members.length})
                    </h4>
                    <table className="users-table">
                      <thead>
                        <tr>
                          <th>Nama</th>
                          <th>E-mel</th>
                          <th>Telefon</th>
                          <th>Jabatan</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedGroup.members.map((member: any) => (
                          <tr key={member.id}>
                            <td>
                              <div className="user-cell">
                                <UserIcon size={16} />
                                <span>{member.name}</span>
                              </div>
                            </td>
                            <td>{member.email}</td>
                            <td>{member.phone || '-'}</td>
                            <td>{member.jawatan || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
                    <Users size={48} style={{ margin: '0 auto 10px', opacity: 0.5 }} />
                    <p>Tiada ahli dalam kumpulan ini lagi</p>
                  </div>
                )}

                <div className="modal-actions" style={{ marginTop: '20px' }}>
                  <button 
                    type="button" 
                    onClick={() => setShowMembersModal(false)} 
                    className="btn btn-secondary"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
