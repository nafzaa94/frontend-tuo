import { useState, useEffect } from 'react';
import { surveyAPI } from '../api/client';
import api, { userAPI } from '../api/client';
import { useAuthStore } from '../store/authStore';
import { BarChart3, FileEdit, Eye, TrendingUp, Users } from 'lucide-react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import '../styles/dashboard.css';

export default function DashboardPage() {
  const [surveys, setSurveys] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);
  const [mobileUsers, setMobileUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Get auth info
  const admin = useAuthStore((s) => s.admin);
  const isSuperAdmin = useAuthStore((s) => s.isSuperAdmin());

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [surveysRes, adminsRes, mobileRes] = await Promise.all([
        surveyAPI.getSurveys(),
        api.get('/users'),
        userAPI.getUsers(),
      ]);
      
      let filteredSurveys = surveysRes.data;
      let filteredMobileUsers = mobileRes.data;
      
      // Filter data for regular ADMIN (show only their own surveys and users)
      if (!isSuperAdmin && admin?.id) {
        filteredSurveys = surveysRes.data.filter((s: any) => s.created_by === admin.id);
        
        // Filter mobile users - get members from groups in admin's pejabat
        const userIdsSet = new Set<string>();
        
        try {
          // Fetch groups (already filtered by pejabat from backend)
          const groupsRes = await api.get('/groups');
          
          // Get group IDs (already filtered by pejabat from backend)
          const adminGroupIds = groupsRes.data.map((g: any) => g.id);
          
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
        } catch (error) {
          console.error('Failed to fetch groups:', error);
        }
        
        filteredMobileUsers = mobileRes.data.filter((u: any) => userIdsSet.has(u.id));
      }
      
      setSurveys(filteredSurveys);
      setAdminUsers(adminsRes.data);
      setMobileUsers(filteredMobileUsers);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const publishedCount = surveys.filter((s: any) => s.status === 'published').length;
  const draftCount = surveys.filter((s: any) => s.status === 'draft').length;
  const completedCount = surveys.filter((s: any) => s.status === 'completed').length;

  // Chart data - only show admins for SUPERADMIN
  const userStatsData = isSuperAdmin 
    ? [
        { name: 'Pentadbir', value: adminUsers.length, color: '#1e3a8a' },
        { name: 'Pengguna', value: mobileUsers.length, color: '#dc2626' },
      ]
    : [
        { name: 'Pengawai Lapangan', value: mobileUsers.length, color: '#dc2626' },
      ];

  const trendData = [
    { bulan: 'Jan', Tugasan: 4 },
    { bulan: 'Feb', Tugasan: 7 },
    { bulan: 'Mar', Tugasan: 5 },
    { bulan: 'Apr', Tugasan: 9 },
    { bulan: 'Mei', Tugasan: 12 },
    { bulan: 'Jun', Tugasan: surveys.length },
  ];

  const barData = [
    { kategori: 'Diterbitkan', jumlah: publishedCount, fill: '#16a34a' },
    { kategori: 'Draf', jumlah: draftCount, fill: '#f59e0b' },
    { kategori: 'Selesai', jumlah: completedCount, fill: '#6b7280' },
  ];

  return (
    <div className="dashboard">
      <main className="dashboard-main">
        {/* Welcome Section */}
        <div className="welcome-card">
          <div className="welcome-content">
            <h2>Selamat Datang, {admin?.username || 'Pentadbir'}!</h2>
            <p>
              {isSuperAdmin 
                ? 'Ini adalah ringkasan aktiviti sistem keseluruhan.' 
                : 'Ini adalah ringkasan aktiviti tugasan anda.'}
            </p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon">
              <BarChart3 size={36} />
            </div>
            <div className="stat-content">
              <h3>{loading ? '...' : surveys.length}</h3>
              <p>{isSuperAdmin ? 'Jumlah Tugasan' : 'Tugasan Anda'}</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon stat-icon-success">
              <Eye size={36} />
            </div>
            <div className="stat-content">
              <h3>{loading ? '...' : publishedCount}</h3>
              <p>Diterbitkan</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon stat-icon-warning">
              <FileEdit size={36} />
            </div>
            <div className="stat-content">
              <h3>{loading ? '...' : draftCount}</h3>
              <p>Draf</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon stat-icon-info">
              <Users size={36} />
            </div>
            <div className="stat-content">
              <h3>{loading ? '...' : mobileUsers.length}</h3>
              <p>{isSuperAdmin ? 'Jumlah Pengguna' : 'Pengawai Lapangan'}</p>
            </div>
          </div>
        </div>

        {/* Analytics Section */}
        <div className="analytics-section">
          <h3 className="section-title">Analitik & Prestasi</h3>
          
          <div className="charts-grid">
            {/* Bar Chart - Survey Status */}
            <div className="chart-card">
              <div className="chart-header">
                <h4>Status Tugasan</h4>
                <BarChart3 size={20} />
              </div>
              <div className="chart-body">
                {loading ? (
                  <div className="loading">Memuatkan graf...</div>
                ) : (
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={barData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="kategori" stroke="#6b7280" style={{ fontSize: '0.875rem' }} />
                      <YAxis stroke="#6b7280" style={{ fontSize: '0.875rem' }} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'white',
                          border: '2px solid #e5e7eb',
                          borderRadius: '8px',
                          fontSize: '0.875rem'
                        }}
                      />
                      <Bar dataKey="jumlah" radius={[8, 8, 0, 0]}>
                        {barData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Line Chart - Trend */}
            <div className="chart-card">
              <div className="chart-header">
                <h4>Jumlah Pengumpulan Data</h4>
                <TrendingUp size={20} />
              </div>
              <div className="chart-body">
                {loading ? (
                  <div className="loading">Memuatkan graf...</div>
                ) : (
                  <ResponsiveContainer width="100%" height={240}>
                    <LineChart data={trendData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="bulan" stroke="#6b7280" style={{ fontSize: '0.875rem' }} />
                      <YAxis stroke="#6b7280" style={{ fontSize: '0.875rem' }} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'white',
                          border: '2px solid #e5e7eb',
                          borderRadius: '8px',
                          fontSize: '0.875rem'
                        }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="Tugasan" 
                        stroke="#1e3a8a" 
                        strokeWidth={3}
                        dot={{ fill: '#1e3a8a', r: 5 }}
                        activeDot={{ r: 7, fill: '#dc2626' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Pie Chart - User Statistics */}
            <div className="chart-card">
              <div className="chart-header">
                <h4>Statistik Pengawai Lapangan</h4>
                <Users size={20} />
              </div>
              <div className="chart-body">
                {loading ? (
                  <div className="loading">Memuatkan graf...</div>
                ) : (adminUsers.length === 0 && mobileUsers.length === 0) ? (
                  <div className="empty-chart">Tiada data</div>
                ) : (
                  <ResponsiveContainer width="100%" height={240}>
                    <PieChart>
                      <Pie
                        data={userStatsData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {userStatsData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Legend 
                        verticalAlign="bottom" 
                        height={36}
                        formatter={(value, entry: any) => `${value}: ${entry.payload.value}`}
                        wrapperStyle={{
                          paddingTop: '20px',
                          fontSize: '14px',
                          fontWeight: '600',
                          color: '#1e3a8a'
                        }}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'white',
                          border: '2px solid #e5e7eb',
                          borderRadius: '8px',
                          fontSize: '0.875rem'
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
