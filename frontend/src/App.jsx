
import { useCallback, useEffect, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
  CartesianGrid
} from 'recharts'
import './App.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

function App() {
    // Authentication states
  const [authToken, setAuthToken] = useState(
    () => localStorage.getItem('meetingmind_token') || ''
  )
  const [authUser, setAuthUser] = useState(null)
  const [activeSessions, setActiveSessions] = useState([])
  const [sessionsLoading, setSessionsLoading] = useState(false)
  const [sessionsError, setSessionsError] = useState('')
  const [sessionsMessage, setSessionsMessage] = useState('')
  const [authMode, setAuthMode] = useState('login')
  const [authName, setAuthName] = useState('')
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [authLoading, setAuthLoading] = useState(false)
  const [authChecked, setAuthChecked] = useState(false)

  // Change Password states
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [securityMessage, setSecurityMessage] = useState('')

  useEffect(() => {
  const verifySession = async () => {
    const token =
      localStorage.getItem('meetingmind_token') ||
      sessionStorage.getItem('meetingmind_token')

    if (!token) {
      setAuthChecked(true)
      return
    }

    try {
      const response = await fetch(`${API_URL}/api/auth/me`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      if (!response.ok) {
        throw new Error('Session expired')
      }

      const data = await response.json()

      setAuthToken(token)
      setAuthUser(data)
      setProfileName(data.name)
      setProfileEmail(data.email)
    } catch (error) {
      localStorage.removeItem('meetingmind_token')
      sessionStorage.removeItem('meetingmind_token')
      setAuthToken('')
      setAuthUser(null)
    } finally {
      setAuthChecked(true)
    }
  }

  verifySession()
}, [])
  const [authError, setAuthError] = useState('')
  const [analytics, setAnalytics] = useState(null)
  const [meetings, setMeetings] = useState([])
  const [meetingSearch, setMeetingSearch] = useState('')
  const [allActionItems, setAllActionItems] = useState([])
  const [page, setPage] = useState('dashboard')
  const [menuMeetingId, setMenuMeetingId] = useState(null)
  const [pinnedMeetingIds, setPinnedMeetingIds] = useState([])
  const [selectedMeeting, setSelectedMeeting] = useState(null)
  const [meetingDetail, setMeetingDetail] = useState(null)

  // Automatically refresh meeting processing status
  useEffect(() => {
    if (page !== 'meeting-detail' || !selectedMeeting) return;

    let active = true;
    let timer = null;

    const refreshMeetingStatus = async () => {
      try {
        const response = await fetch(`${API_URL}/api/meetings/${selectedMeeting}`);
        if (!response.ok) return;
        const data = await response.json();
        if (!active) return;

        setMeetingDetail(prev => ({ ...prev, ...data }));

        if (data.processing_status === 'completed' ||
            data.processing_status === 'failed') {
          if (timer) clearInterval(timer);
        }
      } catch (error) {
        console.error('Meeting status refresh failed:', error);
      }
    };

    refreshMeetingStatus();
    timer = setInterval(refreshMeetingStatus, 2000);

    return () => {
      active = false;
      if (timer) clearInterval(timer);
    };
  }, [page, selectedMeeting]);

  const [editingMeetingTitle, setEditingMeetingTitle] = useState(false)
  const [meetingTitleDraft, setMeetingTitleDraft] = useState('')
  const [loading, setLoading] = useState(true)
  const [detailLoading, setDetailLoading] = useState(false)
  const [error, setError] = useState('')
  const [lastUpdated, setLastUpdated] = useState(null)
const [uploadTitle, setUploadTitle] = useState('')
const [uploadAgenda, setUploadAgenda] = useState('')
const [audioFile, setAudioFile] = useState(null)
const [uploading, setUploading] = useState(false)
const [uploadMessage, setUploadMessage] = useState('')
const [profileName, setProfileName] = useState('Arulmozhi')
const [profileEmail, setProfileEmail] = useState('')
const [isEditingProfile, setIsEditingProfile] = useState(false)
const [darkMode, setDarkMode] = useState(false)
const [fontSize, setFontSize] = useState('medium')
const [compactLayout, setCompactLayout] = useState(false)
const [notifications, setNotifications] = useState(true)
const [summaryNotification, setSummaryNotification] = useState(true)
const [taskReminderNotification, setTaskReminderNotification] = useState(true)
const [emailNotifications, setEmailNotifications] = useState(false)
const [language, setLanguage] = useState('English')
const [timeZone, setTimeZone] = useState('Asia/Kolkata')
const [dateFormat, setDateFormat] = useState('DD/MM/YYYY')
const [timeFormat, setTimeFormat] = useState('12')
const [dataRetention, setDataRetention] = useState('forever')
const [workspaceName, setWorkspaceName] = useState('My MeetingMind Workspace')
const [defaultMeetingTitle, setDefaultMeetingTitle] = useState('')
const [defaultAgenda, setDefaultAgenda] = useState('')
const [meetingLanguage, setMeetingLanguage] = useState('')
const [audioQuality, setAudioQuality] = useState('high')
const [transcriptionModel, setTranscriptionModel] = useState('small')
const [summaryLength, setSummaryLength] = useState('medium')
const [summaryFormat, setSummaryFormat] = useState('structured')
const [actionItemExtraction, setActionItemExtraction] = useState(true)
const [keyPointDetection, setKeyPointDetection] = useState(true)
const [preferredExportFormat, setPreferredExportFormat] = useState('pdf')
const [storageUsage, setStorageUsage] = useState(null)
const loadStorageUsage = async () => {
  try {
    const response = await fetch(`${API_URL}/api/storage`)

    if (!response.ok) {
      throw new Error('Storage fetch failed')
    }

    const data = await response.json()
    setStorageUsage(data)
  } catch (error) {
    console.error('Storage loading failed:', error)
  }
}
const saveSettings = async (extraData = {}) => {
  try {
    const response = await fetch(`${API_URL}/api/settings`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        profile_name: profileName,
        profile_email: profileEmail,
        language: language,
        workspace_name: workspaceName,
        default_meeting_title: defaultMeetingTitle,
        default_agenda: defaultAgenda,
        timezone: timeZone,
        dark_mode: darkMode,
        notifications_enabled: notifications,
settings_data: {
  meeting_language: meetingLanguage,
  audio_quality: audioQuality,
  transcription_model: transcriptionModel,
  summary_length: summaryLength,
  summary_format: summaryFormat,
  action_item_extraction: actionItemExtraction,
  key_point_detection: keyPointDetection,
  summary_notification: summaryNotification,
task_reminder_notification: taskReminderNotification,
email_notifications: emailNotifications,
font_size: fontSize,
compact_layout: compactLayout,
date_format: dateFormat,
time_format: timeFormat,
data_retention: dataRetention,
preferred_export_format: preferredExportFormat
},
        ...extraData
      })
    })

    if (!response.ok) {
      throw new Error('Settings save failed')
    }

    alert('Settings saved successfully!')
  } catch (error) {
    console.error(error)
    alert('Unable to save settings. Check backend connection.')
  }
}
useEffect(() => {
  const loadSettings = async () => {
    try {
      const response = await fetch(`${API_URL}/api/settings`)

      if (!response.ok) {
        throw new Error('Failed to load settings')
      }

      const data = await response.json()

      setProfileName(data.profile_name || 'Arulmozhi')
      setProfileEmail(data.profile_email || '')
      setWorkspaceName(data.workspace_name || 'My MeetingMind Workspace')
      setDefaultMeetingTitle(data.default_meeting_title || '')
      setDefaultAgenda(data.default_agenda || '')
      setMeetingLanguage(data.settings_data?.meeting_language ?? '')
      setAudioQuality(data.settings_data?.audio_quality || 'high')
      setTranscriptionModel(data.settings_data?.transcription_model || 'small')
      setSummaryLength(data.settings_data?.summary_length || 'medium')
      setSummaryFormat(data.settings_data?.summary_format || 'structured')
      setActionItemExtraction(data.settings_data?.action_item_extraction ?? true)
      setKeyPointDetection(data.settings_data?.key_point_detection ?? true) 
      setDarkMode(data.dark_mode ?? false)
      setNotifications(data.notifications_enabled ?? true)
      setSummaryNotification(data.settings_data?.summary_notification ?? true)
      setTaskReminderNotification(data.settings_data?.task_reminder_notification ?? true)
      setEmailNotifications(data.settings_data?.email_notifications ?? false)
      setFontSize(data.settings_data?.font_size || 'medium')
      setCompactLayout(data.settings_data?.compact_layout ?? false)
      setLanguage(data.language || 'English')
      setTimeZone(data.timezone || 'Asia/Kolkata')
      setDateFormat(data.settings_data?.date_format || 'DD/MM/YYYY')
      setTimeFormat(data.settings_data?.time_format || '12') 
      setDataRetention(data.settings_data?.data_retention || 'forever') 
      setPreferredExportFormat(data.settings_data?.preferred_export_format || 'pdf')

    } catch (error) {
      console.error('Settings loading failed:', error)
    }
  }

  loadSettings()
  loadStorageUsage()
}, [])

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const [a, m] = await Promise.all([
        fetch(`${API_URL}/api/analytics/`),
        fetch(`${API_URL}/api/meetings`)
      ])

      if (!a.ok || !m.ok) throw new Error('Unable to fetch data')

      setAnalytics(await a.json())
      const meetingsData = await m.json()
setMeetings(meetingsData)

const meetingDetails = await Promise.all(
  meetingsData.map(async (meeting) => {
    const response = await fetch(`${API_URL}/api/meetings/${meeting.id}`)
    if (!response.ok) return null
    return response.json()
  })
)

const items = meetingDetails
  .filter(Boolean)
  .flatMap(detail =>
    (detail.action_items || []).map(item => ({
      ...item,
      meeting_id: detail.id,
      meeting_title: detail.title
    }))
  )

setAllActionItems(items)
      setLastUpdated(new Date())
    } catch (err) {
      console.error(err)
      setError('Backend connection failed. Check the API server.')
    } finally {
      setLoading(false)
    }
  }, [])

  const handleLogin = async (e) => {
    e.preventDefault()
    setAuthError('')
    setAuthLoading(true)

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: authEmail,
          password: authPassword
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Login failed')
      }

      localStorage.removeItem('meetingmind_token')
      sessionStorage.removeItem('meetingmind_token')

      if (rememberMe) {
        localStorage.setItem('meetingmind_token', data.access_token)
      } else {
        sessionStorage.setItem('meetingmind_token', data.access_token)
      }

      setAuthToken(data.access_token)
      setAuthUser(data.user)
      setProfileName(data.user.name)
      setProfileEmail(data.user.email)
      setAuthPassword('')
    } catch (error) {
      setAuthError(error.message)
    } finally {
      setAuthLoading(false)
    }
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    setAuthError('')
    setAuthLoading(true)

    try {
      const response = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: authName,
          email: authEmail,
          password: authPassword
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Registration failed')
      }

      setAuthMode('login')
      setAuthPassword('')
      setAuthError('Account created! Please sign in.')
    } catch (error) {
      setAuthError(error.message)
    } finally {
      setAuthLoading(false)
    }
  }
const loadActiveSessions = async () => {
  if (!authToken) return

  setSessionsLoading(true)
  setSessionsError('')
  setSessionsMessage('')

  try {
    const response = await fetch(`${API_URL}/api/auth/sessions`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${authToken}`
      }
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.detail || 'Failed to load active sessions')
    }

    setActiveSessions(Array.isArray(data.sessions) ? data.sessions : [])
  } catch (error) {
    setSessionsError(error.message)
  } finally {
    setSessionsLoading(false)
  }
}
useEffect(() => {
  if (page === 'settings' && authToken) {
    loadActiveSessions()
  }
}, [page, authToken])

const logoutSession = async (sessionId) => {
  const confirmed = window.confirm(
    'Are you sure you want to log out this device?'
  )

  if (!confirmed) return

  try {
    const response = await fetch(
      `${API_URL}/api/auth/sessions/${sessionId}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${authToken}`
        }
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.detail || 'Failed to logout session')
    }

    setSessionsMessage('Device logged out successfully.')
    await loadActiveSessions()
  } catch (error) {
    setSessionsError(error.message)
  }
}

  const handleLogout = () => {
    localStorage.removeItem('meetingmind_token')
    sessionStorage.removeItem('meetingmind_token')
    setAuthToken('')
    setAuthUser(null)
    setAnalytics(null)
    setMeetings([])
    setAllActionItems([])
    setPage('dashboard')
  }

  

  const openMeeting = async (id) => {
    setPage('meeting-detail')
    setSelectedMeeting(id)
    setMeetingDetail(null)
    setDetailLoading(true)

    try {
      const response = await fetch(`${API_URL}/api/meetings/${id}`)
      if (!response.ok) throw new Error('Could not load meeting details')
      setMeetingDetail(await response.json())
    } catch (err) {
      console.error(err)
      setError('Unable to load meeting details.')
    } finally {
      setDetailLoading(false)
    }
  }


const uploadMeeting = async (e) => {
  e.preventDefault()

  if (!audioFile) {
    setUploadMessage('Please select an audio file.')
    return
  }

  const formData = new FormData()
  formData.append('file', audioFile)
  formData.append('title', uploadTitle || audioFile.name)
  formData.append('agenda', uploadAgenda)
  formData.append('model_size', 'base')
  formData.append('language', meetingLanguage)

  setUploading(true)
  setUploadMessage('Uploading your meeting...')

  try {
    const response = await fetch(`${API_URL}/api/meetings/upload`, {
      method: 'POST',
      body: formData
    })

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.detail || 'Upload failed')
    }

    setUploadMessage(
      'Audio uploaded successfully! AI processing is running in the background.'
    )

    setAudioFile(null)
    setUploadTitle('')
    setUploadAgenda('')

    await loadDashboard()

    if (result.meeting_id) {
      await openMeeting(result.meeting_id)
    }
  } catch (err) {
    setUploadMessage(`Error: ${err.message}`)
  } finally {
    setUploading(false)
  }
}

const deleteMeetingById = async (meetingId) => {
  try {
    const response = await fetch(
      `${API_URL}/api/meetings/${meetingId}`,
      { method: 'DELETE' }
    )

    if (!response.ok) {
      throw new Error('Failed to delete meeting')
    }

    await loadDashboard()
    alert('Meeting deleted successfully!')
  } catch (error) {
    console.error(error)
    alert('Unable to delete meeting.')
  }
}
const renameMeetingById = async (meetingId, newTitle) => {
  try {
    const response = await fetch(
      `${API_URL}/api/meetings/${meetingId}/rename`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ title: newTitle })
      }
    )

    if (!response.ok) {
      throw new Error('Rename failed')
    }

    await loadDashboard()
    alert('Meeting renamed successfully!')
  } catch (error) {
    console.error(error)
    alert('Unable to rename meeting.')
  }
}
const markTaskCompleted = async (itemId) => {
  try {
    const response = await fetch(
      `${API_URL}/api/action-items/${itemId}/complete`,
      { method: 'PATCH' }
    )

    if (!response.ok) {
      throw new Error('Unable to update task')
    }

    await loadDashboard()
    alert('Task marked as completed!')
  } catch (error) {
    console.error(error)
    alert('Unable to complete task.')
  }
}
const reopenTask = async (itemId) => {
  try {
    const response = await fetch(
      `${API_URL}/api/action-items/${itemId}/status`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          is_completed: false,
        }),
      }
    )

    if (!response.ok) {
      throw new Error('Unable to reopen task')
    }

    await loadDashboard()
    alert('Task reopened successfully!')
  } catch (error) {
    console.error(error)
    alert('Unable to reopen task.')
  }
}
 useEffect(() => {
  if (authChecked && authToken && authUser) {
    loadDashboard()
  }
}, [authChecked, authToken, authUser, loadDashboard])
  const stats = [
    {
      title: 'Total Meetings',
      value: analytics?.total_meetings ?? 0,
      description: 'Meetings recorded',
      icon: '📅',
      color: 'purple'
    },
    {
      title: 'Meeting Hours',
      value: Number(analytics?.total_duration_hours ?? 0).toFixed(2),
      description: 'Total discussion time',
      icon: '⏱️',
      color: 'blue'
    },
    {
      title: 'Action Items',
      value: analytics?.total_action_items ?? 0,
      description: 'Tasks identified by AI',
      icon: '📋',
      color: 'orange'
    },
    {
      title: 'Completion Rate',
      value: `${analytics?.task_completion_percentage ?? 0}%`,
      description: 'Tasks completed',
      icon: '✅',
      color: 'green'
    }
  ]

  const monthlyData = (analytics?.monthly_meetings ?? []).map(item => ({
    month: new Date(2026, item.month - 1).toLocaleString('en', {
      month: 'short'
    }),
    meetings: item.count
  }))

  const taskData = [
    { name: 'Completed', value: analytics?.completed_tasks ?? 0 },
    { name: 'Pending', value: analytics?.pending_tasks ?? 0 }
  ]

  const taskColors = ['#16a34a', '#f59e0b']

  const nav = (name, label, icon) => (
    <button
      className={`nav-link ${page === name || (name === 'meetings' && page === 'meeting-detail') ? 'active' : ''}`}
      onClick={() => setPage(name)}
    >
      {icon} {label}
    </button>
  )
  if (!authChecked) {
  return <div className="loading-screen">Loading MeetingMind...</div>
}

if (!authToken || !authUser) {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <img src="/meetingmind-logo.png" alt="MeetingMind Logo" className="auth-logo" />
        <p>Your Intelligent Meeting Assistant</p>

        <h2>{authMode === 'login' ? 'Welcome Back' : 'Create Account'}</h2>

        <form onSubmit={authMode === 'login' ? handleLogin : handleRegister}>
          {authMode === 'register' && (
            <input
              type="text"
              placeholder="Full Name"
              value={authName}
              onChange={(e) => setAuthName(e.target.value)}
              required
            />
          )}

          <input
            type="email"
            placeholder="Email Address"
            value={authEmail}
            onChange={(e) => setAuthEmail(e.target.value)}
            required
          />

          <div className="password-field">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Password"
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
              required
            />
            <button type="button" onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>

          {authMode === 'login' && (
            <label>
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              Remember Me
            </label>
          )}

          {authError && <p className="auth-error">{authError}</p>}

          <button type="submit" disabled={authLoading}>
            {authLoading
              ? 'Please wait...'
              : authMode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>

        {authMode === 'login' && (
          <button type="button" onClick={() => alert('Password reset is not configured yet.')}>
            Forgot Password?
          </button>
        )}

        <p>
          {authMode === 'login'
            ? "Don't have an account?"
            : 'Already have an account?'}
          <button
            type="button"
            onClick={() => {
              setAuthMode(authMode === 'login' ? 'register' : 'login')
              setAuthError('')
            }}
          >
            {authMode === 'login' ? 'Create New Account' : 'Sign In'}
          </button>
        </p>
      </div>
    </div>
  )
}

  return (
    <div className={`app ${darkMode ? 'dark-mode' : ''}`}>
      <aside className="sidebar">
        <div className="brand">
          <img src="/meetingmind-logo.png" alt="MeetingMind" className="brand-logo" />
          
        </div>

        <p className="menu-title">WORKSPACE</p>

        <nav>
          {nav('dashboard', 'Dashboard', '▦')}
          {nav('meetings', 'Meetings', '🎙')}
          {nav('history', 'History', '🕘')}
          {nav('upload', 'Upload Meeting', '⬆️')}
          {nav('analytics', 'Analytics', '📊')}
          {nav('tasks', 'Action Items', '✓')}
          {nav('settings', 'Settings', '⚙️')}
        </nav>

        <div className="sidebar-bottom">
          <div className="online-dot"></div>
          <span>AI POWERED MEETING SPACE</span>
          <small>Version 2.1</small>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h1>
              {page === 'dashboard' ? 'Dashboard' :
               page === 'meetings' ? 'Meetings' :
               page === 'meeting-detail' ? 'Meeting Details' :
               page === 'history' ? 'Meeting History' :
               page === 'upload' ? 'Upload Meeting' :
               page === 'analytics' ? 'Analytics' : 'Action Items'}
            </h1>
            <p>
              {page === 'dashboard' ? 'Your meeting intelligence overview' :
               page === 'meetings' ? 'Browse and explore your meetings' :
               page === 'meeting-detail' ? 'Transcript, AI summary and decisions' :
               page === 'upload' ? 'Upload and process your meeting audio' :
               page === 'analytics' ? 'Meeting performance and statistics' :
               'Tasks identified from your meetings'}
            </p>
          </div>

          <div className="topbar-actions">
            <button className="refresh-button" onClick={loadDashboard} disabled={loading}>
              {loading ? 'Loading...' : '↻ Refresh'}
            </button>
            <div className="profile">AM</div>
          </div>
        </header>

        {error && (
          <div className="error-message">
            {error}
            <button onClick={() => {
              setError('')
              loadDashboard()
            }}>Try again</button>
          </div>
        )}

        {page === 'dashboard' && (
          <>
            <section className="welcome">
              <div>
                <span className="welcome-label">MEETING INTELLIGENCE PLATFORM</span>
                <h2>Make every meeting productive.</h2>
                <p>Transform conversations into insights, decisions and actionable tasks.</p>
              </div>
              <div className="welcome-icon">🎧</div>
            </section>

            <section className="stats-grid">
              {stats.map(stat => (
                <div className="stat-card" key={stat.title}>
                  <div className={`stat-icon ${stat.color}`}>{stat.icon}</div>
                  <span>{stat.title}</span>
                  <h2>{loading ? '...' : stat.value}</h2>
                  <p>{stat.description}</p>
                </div>
              ))}
            </section>

            <section className="content-grid">
              <div className="panel">
                <div className="panel-heading">
                  <div><h3>Meeting Activity</h3><p>Monthly meeting statistics</p></div>
                  <span className="chart-tag">MONTHLY</span>
                </div>
                <div className="chart-area">
                  {monthlyData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlyData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="month" />
                        <YAxis allowDecimals={false} />
                        <Tooltip />
                        <Bar dataKey="meetings" name="Meetings" fill="#7658e8" radius={[7, 7, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <div className="chart-empty">No meeting activity yet</div>}
                </div>
              </div>

              <div className="panel">
                <div className="panel-heading">
                  <div><h3>Task Overview</h3><p>AI identified action items</p></div>
                  <span className="chart-tag">TASKS</span>
                </div>
                <div className="chart-area">
                  {taskData.some(item => item.value > 0) ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={taskData} dataKey="value" nameKey="name"
                          cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={4}>
                          {taskData.map((entry, index) => (
                            <Cell key={entry.name} fill={taskColors[index]} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : <div className="chart-empty">No action items yet</div>}
                </div>
                <div className="task-summary">
                  <span>🟢 Completed: {analytics?.completed_tasks ?? 0}</span>
                  <span>🟠 Pending: {analytics?.pending_tasks ?? 0}</span>
                </div>
              </div>
            </section>

           <section className="panel recent">
  <div className="panel-heading">
    <div>
      <h3>Current Meeting</h3>
      <p>Your latest processed meeting</p>
    </div>
    <span className="chart-tag">
      {meetings.length > 0 ? 'LATEST' : 'EMPTY'}
    </span>
  </div>

  {meetings.length > 0 ? (
    (() => {
      const currentMeeting = [...meetings].sort(
        (a, b) => new Date(b.created_at) - new Date(a.created_at)
      )[0]

      return (
        <button
          className="meeting-item meeting-clickable"
          onClick={() => openMeeting(currentMeeting.id)}
        >
          <div className="meeting-avatar">🎙</div>
          <div className="meeting-info">
            <h4>{currentMeeting.title}</h4>
            <p>{currentMeeting.audio_filename || 'Meeting recording'}</p>
          </div>
          <span className="meeting-duration">
            {Math.round((currentMeeting.duration_seconds || 0) / 60)} min →
          </span>
        </button>
      )
    })()
  ) : (
    <div className="empty-meetings">No current meeting. Upload a meeting to get started.</div>
  )}
</section>
          </>
        )}

        {page === 'meetings' && (
          <section className="panel page-panel">
            <div className="panel-heading">
              <div><h3>All Meetings</h3><p>Select a meeting to view its full details</p></div>
              <div className="meeting-search">
  <input
    type="text"
    placeholder="Search meetings by title or filename..."
    value={meetingSearch}
    onChange={(e) => setMeetingSearch(e.target.value)}
  />
</div>
<span className="chart-tag">{meetings.length} TOTAL</span>
            </div>

            {meetings.length === 0 ? (
              <div className="empty-meetings">No meetings available. Upload a meeting to get started.</div>
) : (
  <>
          {[...meetings].filter(meeting =>
  `${meeting.title || ''} ${meeting.audio_filename || ''}`
    .toLowerCase()
    .includes(meetingSearch.toLowerCase().trim())
).length === 0 && meetingSearch.trim() !== '' && (
  <div className="empty-meetings">
    <h3>No matching meetings found</h3>
    <p>Try searching with a different meeting title or audio filename.</p>
  </div>
)}
          <div className="meeting-list">
  {[...meetings]
    .filter(meeting =>
      `${meeting.title || ''} ${meeting.audio_filename || ''}`
        .toLowerCase()
        .includes(meetingSearch.toLowerCase().trim())
    )
    .sort((a, b) =>
      Number(pinnedMeetingIds.includes(b.id)) -
      Number(pinnedMeetingIds.includes(a.id))
    )
    .map(meeting => (
                  <button className="meeting-item meeting-clickable" key={meeting.id}
                    onClick={() => openMeeting(meeting.id)}>
                    <div className="meeting-avatar">🎙</div>
                    <div className="meeting-info">
                      <h4>{meeting.title}</h4>
                      <p>{meeting.audio_filename}</p>
                      <small>{meeting.created_at ? new Date(meeting.created_at).toLocaleString() : ''}</small>
                    </div>
                    <span className="meeting-duration">
                      {Math.round((meeting.duration_seconds || 0) / 60)} min →
                    </span>
                  </button>
                ))}
              </div>
  </>
            )}
          </section>
        )}


        {page === 'upload' && (
          <section className="panel page-panel">
            <div className="panel-heading">
              <div>
                <h3>Upload Meeting Audio</h3>
                <p>Upload your recording to generate AI meeting insights.</p>
              </div>
            </div>

            <form onSubmit={uploadMeeting}>
              <div style={{ marginBottom: '18px' }}>
                <label>Meeting Title</label>
                <input
                  type="text"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="Enter meeting title"
                  style={{ display: 'block', width: '100%', padding: '12px', marginTop: '8px' }}
                />
              </div>

              <div style={{ marginBottom: '18px' }}>
                <label>Meeting Agenda</label>
                <textarea
                  value={uploadAgenda}
                  onChange={(e) => setUploadAgenda(e.target.value)}
                  placeholder="Enter meeting agenda"
                  rows="4"
                  style={{ display: 'block', width: '100%', padding: '12px', marginTop: '8px' }}
                />
              </div>

              <div style={{ marginBottom: '18px' }}>
                <label>Select Meeting Audio</label>
                <input
                  type="file"
                  accept="audio/*,.wav,.mp3,.m4a"
                  onChange={(e) => setAudioFile(e.target.files[0])}
                  style={{ display: 'block', marginTop: '10px' }}
                />
              </div>

              <button type="submit" disabled={uploading}>
                {uploading ? 'Processing...' : 'Upload & Process Meeting'}
              </button>

              {uploadMessage && (
                <p style={{ marginTop: '16px' }}>{uploadMessage}</p>
              )}
            </form>
          </section>
        )}


        {page === 'meeting-detail' && (
          <section className="meeting-detail-page">
            <button className="back-button" onClick={() => setPage('meetings')}>
              ← Back to Meetings
            </button>

            {detailLoading && <div className="panel">Loading meeting details...</div>}

            {!detailLoading && meetingDetail && (
              <>
                <div className="panel detail-hero">
                  <span className="welcome-label">MEETING RECORD</span>
                  <div className="meeting-title-edit">
  {editingMeetingTitle ? (
    <div>
      <input
        type="text"
        value={meetingTitleDraft}
        onChange={(e) => setMeetingTitleDraft(e.target.value)}
        placeholder="Enter meeting title"
      />
      <button onClick={async () => {
        if (!meetingTitleDraft.trim()) {
          alert('Meeting title cannot be empty')
          return
        }
       const success = await renameMeetingById(
  meetingDetail.id,
  meetingTitleDraft.trim()
)

if (success) {
  setMeetingDetail(prev => ({
    ...prev,
    title: meetingTitleDraft.trim()
  }))
  setEditingMeetingTitle(false)
}
      }}>
        Save
      </button>
      <button onClick={() => setEditingMeetingTitle(false)}>
        Cancel
      </button>
    </div>
  ) : (
    <div>
      <h2>{meetingDetail.title}</h2>
      <button onClick={() => {
        setMeetingTitleDraft(meetingDetail.title)
        setEditingMeetingTitle(true)
      }}>
        Edit
      </button>
    </div>
  )}
</div>
                  <p>🎙 {meetingDetail.audio_filename}</p>
                  <p>📅 {meetingDetail.created_at ? new Date(meetingDetail.created_at).toLocaleString() : 'Date unavailable'}</p>
                  <p>⏱ {Math.round((meetingDetail.duration_seconds || 0) / 60)} minutes</p>
                  <p>Agenda: {meetingDetail.agenda_text || 'No agenda provided'}</p>

{(meetingDetail.processing_status === 'pending' ||
  meetingDetail.processing_status === 'processing') && (
  <div className="processing-status-panel">
    <h3>AI Processing</h3>
    <p>
      {meetingDetail.processing_status === 'pending'
        ? 'Your meeting is waiting to be processed...'
        : 'Your meeting is being processed by AI...'}
    </p>

    <div style={{
      width: '100%',
      height: '10px',
      background: '#e5e7eb',
      borderRadius: '20px',
      overflow: 'hidden'
    }}>
      <div style={{
        width: `${meetingDetail.processing_progress || 0}%`,
        height: '100%',
        background: '#7c3aed',
        transition: 'width 0.4s ease'
      }} />
    </div>

    <p>{meetingDetail.processing_progress || 0}% completed</p>
  </div>
)}

{meetingDetail.processing_status === 'completed' && (
  <p>✅ AI processing completed successfully!</p>
)}

{meetingDetail.processing_status === 'failed' && (
  <p style={{ color: '#dc2626' }}>
    ❌ Processing failed: {meetingDetail.processing_error || 'Unknown error'}
  </p>
)}

                </div>

                <div className="panel">
                  <div className="panel-heading"><div><h3>AI Meeting Summary</h3><p>Key discussion overview</p></div></div>
                  <p className="detail-text">
                    {meetingDetail.summary?.summary_text || 'No summary available.'}
                  </p>
                </div>

                <div className="panel">
                  <div className="panel-heading"><div><h3>Key Decisions</h3><p>Decisions identified by AI</p></div></div>
                  {(meetingDetail.summary?.decisions || []).length === 0
                    ? <p>No decisions recorded.</p>
                    : meetingDetail.summary.decisions.map((decision, index) => (
                      <div className="detail-item" key={index}>
                        <h4>Decision {index + 1}</h4>
                        <p>{decision.decision || decision}</p>
                        {decision.context && <small>Context: {decision.context}</small>}
                      </div>
                    ))}
                </div>

                <div className="panel">
                  <div className="panel-heading"><div><h3>Agenda Coverage</h3><p>Meeting agenda progress</p></div></div>
                  {(meetingDetail.summary?.agenda_status || []).map((item, index) => (
                    <div className="detail-item" key={index}>
                      <h4>{item.agenda_item}</h4>
                      <span className="status-pill">{item.status}</span>
                      {item.evidence && <p>{item.evidence}</p>}
                    </div>
                  ))}
                </div>

                <div className="panel">
                  <div className="panel-heading">
                    <div><h3>Action Items</h3><p>Tasks extracted from this meeting</p></div>
                    <span className="chart-tag">{meetingDetail.action_items?.length || 0} TASKS</span>
                  </div>
                  {(meetingDetail.action_items || []).map((item, index) => (
                    <div className="detail-item action-detail" key={item.id || index}>
                      <h4>{index + 1}. {item.task}</h4>
                      <p>Assignee: {item.assignee || 'Not assigned'}</p>
                      <p>Deadline: {item.deadline || 'Not specified'}</p>
                      <span className={`status-pill ${item.is_completed ? 'completed' : ''}`}>
                        {item.is_completed ? 'Completed' : 'Pending'}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="panel">
                  <div className="panel-heading"><div><h3>Full Transcript</h3><p>Speaker-labelled meeting conversation</p></div></div>
                  <pre className="transcript-box">
                    {meetingDetail.transcript?.cleaned_text || meetingDetail.transcript?.raw_text || 'No transcript available.'}
                  </pre>
                </div>
              </>
            )}
          </section>
        )}

        {page === 'analytics' && (
          <section className="panel page-panel">
            <h3>Meeting Analytics</h3>
            <p>Total meetings: {analytics?.total_meetings ?? 0}</p>
            <p>Total duration: {analytics?.total_duration_hours ?? 0} hours</p>
            <p>Total action items: {analytics?.total_action_items ?? 0}</p>
            <p>Completed tasks: {analytics?.completed_tasks ?? 0}</p>
            <p>Pending tasks: {analytics?.pending_tasks ?? 0}</p>
          </section>
        )}

{page === 'history' && (
  <section className="panel page-panel">
    <div className="panel-heading">
      <div>
        <h3>Meeting History</h3>
        <p>All your previously saved meetings</p>
      </div>
      <span className="chart-tag">
        {meetings.length} SAVED
      </span>
    </div>

    {meetings.length === 0 ? (
      <p className="detail-text">No previous meetings found.</p>
    ) : (
      [...meetings].sort((a, b) =>
  Number(pinnedMeetingIds.includes(b.id)) -
  Number(pinnedMeetingIds.includes(a.id))
).map(meeting => (
        <div className="meeting-row" key={meeting.id}>
          <button
            className="meeting-item meeting-clickable"
            onClick={() => openMeeting(meeting.id)}
          >
            <div className="meeting-info">
              <h4>{meeting.title}</h4>
              <p>View transcript, AI summary and action items →</p>
            </div>
          </button>

          <button
            className="meeting-menu-button"
            onClick={() => setMenuMeetingId(
              menuMeetingId === meeting.id ? null : meeting.id
            )}
          >
            ⋮
          </button>

          {menuMeetingId === meeting.id && (
            <div className="meeting-menu">
              <button onClick={() => {
  setPinnedMeetingIds(prev =>
    prev.includes(meeting.id)
      ? prev.filter(id => id !== meeting.id)
      : [...prev, meeting.id]
  )
  setMenuMeetingId(null)
}}>
  {pinnedMeetingIds.includes(meeting.id) ? '📌 Unpin' : '📌 Pin'}
</button>

<button onClick={() => {
  const newTitle = window.prompt(
    'Enter new meeting name:',
    meeting.title
  )

  if (newTitle && newTitle.trim()) {
    renameMeetingById(meeting.id, newTitle.trim())
  }

  setMenuMeetingId(null)
}}>
  ✏️ Rename
</button>
<button onClick={async () => {
  const shareText = `Meeting: ${meeting.title}\nDate: ${meeting.created_at || ''}`
  try {
    await navigator.clipboard.writeText(shareText)
    alert('Meeting details copied!')
  } catch {
    alert('Unable to copy meeting details.')
  }
  setMenuMeetingId(null)
}}>
  🔗 Share
</button>
<button onClick={() => {
  const password = window.prompt('Set a password:')
  if (password && password.trim()) {
    alert('Lock feature will be implemented securely next.')
  }
  setMenuMeetingId(null)
}}>
  🔒 Lock
</button>
<button onClick={() => setMenuMeetingId(null)}>
  ✖ Close
</button>
           
              <button onClick={() => {
                if (window.confirm(`Delete "${meeting.title}"?`)) {
                  deleteMeetingById(meeting.id)
                }
                setMenuMeetingId(null)
              }}>
                🗑 Delete
              </button>
            </div>
          )}
        </div>
      ))
    )}
  </section>
)}
        
{page === 'tasks' && (
  <section className="panel page-panel">
    <div className="panel-heading">
      <div>
        <h3>Action Items</h3>
        <p>Tasks extracted from all saved meetings</p>
      </div>
      <span className="chart-tag">
        {allActionItems.length} TOTAL
      </span>
    </div>

    {allActionItems.length === 0 ? (
      <p className="detail-text">No action items found.</p>
    ) : (
      allActionItems.map(item => (
        <div
          key={`${item.meeting_id}-${item.id}`}
          className="meeting-item"
          style={{ padding: '18px', marginBottom: '12px' }}
        >
          <div className="meeting-info">
            <h4>{item.task}</h4>
            <p>Meeting: {item.meeting_title}</p>
            <p>Assigned to: {item.assignee || 'Not assigned'}</p>
            <p>Deadline: {item.deadline || 'Not specified'}</p>
            <p>
              Status: {item.is_completed ? 'Completed' : 'Pending'}
            </p>
              {item.is_completed ? (
              <button
                className="primary-button"
                onClick={() => reopenTask(item.id)}
              >
                Reopen Task
              </button>
            ) : (
              <button
                className="primary-button"
                onClick={() => markTaskCompleted(item.id)}
              >
                Mark as Complete
              </button>
            )}
  </div>
        </div>
      ))
    )}
  </section>
)}


{page === 'settings' && (
  <section className="panel page-panel settings-page">
    <div className="panel-heading">
      <div>
        <h3>Settings & Preferences</h3>
        <p>Manage your account, workspace and MeetingMind experience.</p>
      </div>
    </div>

    {/* 1. MY ACCOUNT */}
    <div className="detail-item settings-section">
      <h3>01. My Account</h3>
      <p>Manage your personal information and account details.</p>
      <label>Full Name</label>
      <input
        value={profileName}
        onChange={(e) => setProfileName(e.target.value)}
        disabled={!isEditingProfile}
      />
      <label>Email Address</label>
      <input
        type="email"
        value={profileEmail}
        onChange={(e) => setProfileEmail(e.target.value)}
        placeholder="Enter your email"
        disabled={!isEditingProfile}
      />
      <button className="primary-button"
        onClick={async () => {
  if (isEditingProfile) {
    await saveSettings()
  }
  setIsEditingProfile(!isEditingProfile)
}}>
        {isEditingProfile ? 'Save Profile' : 'Edit Profile'}
      </button>
    </div>

    {/* 2. WORKSPACE */}
    <div className="detail-item settings-section">
      <h3>02. Workspace Preferences</h3>
      <p>Customize your MeetingMind workspace.</p>
      <label>Workspace Name</label>
      <input
  value={workspaceName}
  onChange={(e) => setWorkspaceName(e.target.value)}
/>
      <label>Default Meeting Title</label>
      <input
  value={defaultMeetingTitle}
  onChange={(e) => setDefaultMeetingTitle(e.target.value)}
  placeholder="Enter a default meeting title"
/>
      <label>Default Meeting Agenda</label>
      <textarea
  value={defaultAgenda}
  onChange={(e) => setDefaultAgenda(e.target.value)}
  placeholder="Add your default meeting agenda"
/>
<button
  className="primary-button"
  onClick={() => saveSettings()}
>
  Save Workspace
</button>
    </div>

    {/* 3. MEETING SETTINGS */}
    <div className="detail-item settings-section">
      <h3>03. Meeting Settings</h3>
      <p>Configure your audio and transcription preferences.</p>
      <label>Default Meeting Language</label>
      <select
  value={meetingLanguage}
  onChange={(e) => setMeetingLanguage(e.target.value)}
>
        <option value="">Auto Detect (Recommended)</option>
        <option value="en">English</option>
        <option value="ta">Tamil</option>
        <option value="hi">Hindi</option>
        <option value="te">Telugu</option>
        <option value="ml">Malayalam</option>
        <option value="kn">Kannada</option>
        <option value="bn">Bengali</option>
        <option value="mr">Marathi</option>
        <option value="hi">Hindi</option>
      </select>
      <label>Audio Quality</label>
      <select defaultValue="high">
        <option value="high">High Quality</option>
        <option value="medium">Medium Quality</option>
        <option value="low">Low Quality</option>
      </select>
      <label>Transcription Model</label>
      <select
  value={transcriptionModel}
  onChange={(e) => setTranscriptionModel(e.target.value)}
>
        <option value="small">Small</option>
        <option value="medium">Medium</option>
        <option value="large">Large</option>
      </select>
      <button
  className="primary-button"
  onClick={() => saveSettings()}
>
  Save Meeting Settings
</button>
      <label>Speaker Identification</label>
      <p>Speaker identification depends on backend model availability.</p>
    </div>

    {/* 4. AI PREFERENCES */}
    <div className="detail-item settings-section">
      <h3>04. AI Preferences</h3>
      <p>Choose how MeetingMind organizes meeting insights.</p>
      <label>Summary Length</label>
      <select
  value={summaryLength}
  onChange={(e) => setSummaryLength(e.target.value)}
>
        <option value="short">Short Summary</option>
        <option value="medium">Medium Summary</option>
        <option value="detailed">Detailed Summary</option>
      </select>
      <label>Summary Format</label>
      <select
  value={summaryFormat}
  onChange={(e) => setSummaryFormat(e.target.value)}
>
        <option value="structured">Structured</option>
        <option value="paragraph">Paragraph</option>
        <option value="bullet">Bullet Points</option>
      </select>
      <label>
  <input
    type="checkbox"
    checked={actionItemExtraction}
    onChange={(e) => setActionItemExtraction(e.target.checked)}
  />
  Action Item Extraction
</label>
      <label>
  <input
    type="checkbox"
    checked={keyPointDetection}
    onChange={(e) => setKeyPointDetection(e.target.checked)}
  />
  Key Point Detection
</label>
<button
  className="primary-button"
  onClick={() => saveSettings()}
>
  Save AI Preferences
</button>
    </div>

    {/* 5. NOTIFICATIONS */}
    <div className="detail-item settings-section">
      <h3>05. Notifications</h3>
      <p>Manage alerts and reminders.</p>
      <label>
        <input type="checkbox" checked={notifications}
          onChange={(e) => {
  const value = e.target.checked
  setNotifications(value)
  saveSettings({ notifications_enabled: value })
}}/>
        Meeting Processing Notifications
      </label>
      <label><input
  type="checkbox"
  checked={summaryNotification}
  onChange={(e) => setSummaryNotification(e.target.checked)}
/>Summary Ready Notifications</label>
      <label><input
  type="checkbox"
  checked={summaryNotification}
  onChange={(e) => setSummaryNotification(e.target.checked)}
/>Task Reminders</label>
      <label><input
  type="checkbox"
  checked={emailNotifications}
  onChange={(e) => setEmailNotifications(e.target.checked)}
/> Email Notifications</label>
<button
  className="primary-button"
  onClick={() => saveSettings()}
>
  Save Notifications
</button>
    </div>

    {/* 6. APPEARANCE */}
    <div className="detail-item settings-section">
      <h3>06. Appearance</h3>
      <p>Adjust the visual experience of your workspace.</p>
      <label>
        <input type="checkbox" checked={darkMode}
          onChange={(e) => {
  const value = e.target.checked
  setDarkMode(value)
  saveSettings({ dark_mode: value })
}} />
        {darkMode ? 'Dark Mode Enabled' : 'Light Mode Enabled'}
      </label>
      <label>Font Size</label>
      <select
  value={fontSize}
  onChange={(e) => setFontSize(e.target.value)}
>
        <option value="small">Small</option>
        <option value="medium">Medium</option>
        <option value="large">Large</option>
      </select>
      <label>
  <input
    type="checkbox"
    checked={compactLayout}
    onChange={(e) => setCompactLayout(e.target.checked)}
  />
  Compact Layout
</label>
<button
  className="primary-button"
  onClick={() => saveSettings()}
>
  Save Appearance
</button>
    </div>

    {/* 7. LANGUAGE */}
    <div className="detail-item settings-section">
      <h3>07. Language & Region</h3>
      <p>Set your preferred language and regional format.</p>
      <label>Application Language</label>
      <select value={language}
        onChange={(e) => {
  const value = e.target.value
  setLanguage(value)
  saveSettings({ language: value })
}}>
        <option value="English">English</option>
        <option value="Tamil">Tamil</option>
        <option value="Hindi">Hindi</option>
      </select>
      <label>Time Zone</label>
      <select value={timeZone}
        onChange={(e) => {
  const value = e.target.value
  setTimeZone(value)
  saveSettings({ timezone: value })
}}>
        <option value="Asia/Kolkata">India (IST)</option>
        <option value="UTC">UTC</option>
        <option value="America/New_York">New York</option>
        <option value="Europe/London">London</option>
      </select>
      <label>Date Format</label>
      <select
  value={dateFormat}
  onChange={(e) => setDateFormat(e.target.value)}
>
        <option>DD/MM/YYYY</option>
        <option>MM/DD/YYYY</option>
        <option>YYYY-MM-DD</option>
      </select>
      <label>Time Format</label>
      <select
  value={timeFormat}
  onChange={(e) => setTimeFormat(e.target.value)}
>
        <option value="12">12-hour</option>
        <option value="24">24-hour</option>
      </select>
      <button
  className="primary-button"
  onClick={() => saveSettings()}
>
  Save Language & Region
</button>
    </div>

    {/* 8. PRIVACY */}
    <div className="detail-item settings-section">
      <h3>08. Privacy & Data</h3>
      <p>Review your data management preferences.</p>
      <label>Data Retention Preference</label>
      <select
  value={dataRetention}
  onChange={(e) => setDataRetention(e.target.value)}
>
        <option value="forever">Keep Until Manually Deleted</option>
        <option value="30">30 Days</option>
        <option value="90">90 Days</option>
      </select>
      <button
  className="primary-button"
  onClick={() => saveSettings()}
>
  Save Privacy Settings
</button>
      
<button
  className="primary-button"
  onClick={() => {
    window.location.href = `${API_URL}/api/meetings/export`;
  }}
>
  Export Meeting Data
</button>

<button
  className="primary-button"
  onClick={async () => {
    const confirmed = window.confirm(
      "Are you sure? This will permanently delete all meetings, transcripts, summaries, and action items."
    );

    if (!confirmed) return;

    try {
      const response = await fetch(`${API_URL}/api/meetings`, {
        method: 'DELETE'
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || 'Failed to delete meeting history');
      }

      alert(`Successfully deleted ${result.deleted_count} meetings.`);
      await loadDashboard();

    } catch (error) {
      alert(error.message);
    }
  }}
>
  Delete Meeting History
</button>

    </div>

    {/* 9. STORAGE */}
    <div className="detail-item settings-section">
      <h3>09. Storage & Export</h3>
      <p>Manage meeting files and export formats.</p>
      <div className="storage-usage">
  <h4>Storage Usage</h4>
  {storageUsage ? (
    <>
      <h2>{storageUsage.storage_mb} MB</h2>
      <p>
        Total Database Size: {storageUsage.storage_gb} GB
      </p>
    </>
  ) : (
    <p>Loading storage usage...</p>
  )}
</div>
      <label>Preferred Export Format</label>
      <select
  value={preferredExportFormat}
  onChange={(e) => setPreferredExportFormat(e.target.value)}
>
        <option value="pdf">PDF</option>
        <option value="txt">TXT</option>
        <option value="csv">CSV</option>
      </select>
    <button
  className="primary-button"
  onClick={() => {
    window.location.href = `${API_URL}/api/meetings/export/pdf`
  }}
>
  Export PDF
</button>

<button
  className="primary-button"
  onClick={() => {
    window.location.href = `${API_URL}/api/meetings/export/txt`
  }}
>
  Export TXT
</button>

<button
  className="primary-button"
  onClick={() => {
    window.location.href = `${API_URL}/api/meetings/export/csv`
  }}
>
  Export CSV
</button>

<button
  className="primary-button"
  onClick={() => saveSettings()}
>
  Save Export Preference
</button>
    </div>

   
{/* 10. SECURITY */}
<div className="detail-item settings-section">
  <h3>10. Security</h3>
  <p>Account security and access management.</p>

  <h4>Change Password</h4>

  <form
    onSubmit={async (e) => {
      e.preventDefault()

      if (newPassword !== confirmPassword) {
        setSecurityMessage('New passwords do not match.')
        return
      }

      try {
        const response = await fetch(
          `${API_URL}/api/auth/change-password`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`
            },
            body: JSON.stringify({
              current_password: currentPassword,
              new_password: newPassword
            })
          }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.detail || 'Password change failed')
        }

        setSecurityMessage('Password changed successfully!')
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
      } catch (error) {
        setSecurityMessage(error.message)
      }
    }}
  >
    <label>Current Password</label>
    <input
      type="password"
      value={currentPassword}
      onChange={(e) => setCurrentPassword(e.target.value)}
      required
    />

    <label>New Password</label>
    <input
      type="password"
      value={newPassword}
      onChange={(e) => setNewPassword(e.target.value)}
      minLength={8}
      required
    />

    <label>Confirm New Password</label>
    <input
      type="password"
      value={confirmPassword}
      onChange={(e) => setConfirmPassword(e.target.value)}
      minLength={8}
      required
    />

    <button type="submit">Update Password</button>

    {securityMessage && <p>{securityMessage}</p>}
  </form>

  <hr />

  <h4>Active Sessions</h4>

<div className="sessions-container">
  <div className="sessions-header">
    <div>
      <h5>Your Logged-in Devices</h5>
      <p>Manage devices currently accessing your account.</p>
    </div>

    <button
      type="button"
      onClick={loadActiveSessions}
      disabled={sessionsLoading}
    >
      {sessionsLoading ? 'Refreshing...' : 'Refresh'}
    </button>
  </div>

  {sessionsError && (
    <p style={{ color: 'red' }}>{sessionsError}</p>
  )}

  {sessionsMessage && <p>{sessionsMessage}</p>}

  {sessionsLoading && <p>Loading sessions...</p>}

  {!sessionsLoading && activeSessions.length === 0 && !sessionsError && (
    <p>No active sessions found.</p>
  )}

  {activeSessions.map((session) => (
    <div
      key={session.id}
      className="session-card"
      style={{
        border: '1px solid #ddd',
        borderRadius: '10px',
        padding: '15px',
        marginTop: '12px'
      }}
    >
      <h5>
        {session.device_name || 'Unknown Device'}
        {session.is_current && (
          <span style={{ color: 'green', marginLeft: '10px' }}>
            Current Device
          </span>
        )}
      </h5>

      <p>IP Address: {session.ip_address || 'Unavailable'}</p>
      <p>Login Time: {session.created_at ? new Date(session.created_at).toLocaleString() : 'Unavailable'}</p>
      <p>Last Active: {session.last_active_at ? new Date(session.last_active_at).toLocaleString() : 'Unavailable'}</p>
      <p>Expires: {session.expires_at ? new Date(session.expires_at).toLocaleString() : 'Unavailable'}</p>

{!session.is_current && (
  <button
    type="button"
    className="primary-button"
    onClick={() => logoutSession(session.id)}
    style={{
      marginTop: '10px',
      backgroundColor: '#dc3545',
      color: '#fff',
      border: 'none',
      padding: '8px 16px',
      borderRadius: '6px',
      cursor: 'pointer'
    }}
  >
    Logout
  </button>
)}

    </div>
  ))}
</div>
</div>


    
{/* 11. HELP */}
<div className="detail-item settings-section">
  <h3>11. Help & Support</h3>
  <p>Get assistance with MeetingMind.</p>

  <h4>Frequently Asked Questions</h4>

  <details className="help-item">
    <summary>How do I upload a meeting audio?</summary>
    <p>Go to the Meetings page, select the audio upload option, choose your audio file and start processing.</p>
  </details>

  <details className="help-item">
    <summary>Where can I view meeting summaries?</summary>
    <p>Open your processed meeting to view its transcript, AI-generated summary and action items.</p>
  </details>

  <details className="help-item">
    <summary>Can I download meeting reports?</summary>
    <p>Yes. Open the meeting export options and select your preferred available format.</p>
  </details>

  <details className="help-item">
    <summary>How do I manage my account?</summary>
    <p>Open Settings to manage your profile, preferences, password and active sessions.</p>
  </details>

  <hr />

  <h4>Documentation – Application Usage Guide</h4>

  <details className="help-item">
    <summary>1. Getting Started</summary>
    <p>Register a new account or log in using your existing credentials.</p>
  </details>

  <details className="help-item">
    <summary>2. Upload Meeting Audio</summary>
    <p>Navigate to Meetings, select an audio file and upload it for processing.</p>
  </details>

  <details className="help-item">
    <summary>3. Review Meeting Results</summary>
    <p>View the available transcript, meeting summary and extracted action items.</p>
  </details>

  <details className="help-item">
    <summary>4. Export Meeting Reports</summary>
    <p>Use the available export options to download meeting information.</p>
  </details>

  <details className="help-item">
    <summary>5. Manage Settings</summary>
    <p>Manage your account, workspace, preferences, storage and security settings.</p>
  </details>
</div>


    {/* 12. ABOUT */}
    <div className="detail-item settings-section">
      <h3>12. About MeetingMind</h3>
      <p>Application: MeetingMind</p>
      <p>Version: 2.1</p>
      <p>AI-Powered Meeting Management System</p>
      <p>Built to simplify meeting transcription, summaries and action items.</p>
      <p>Terms & Conditions | Privacy Policy</p>
    </div>

    
{/* 13. LOGOUT */}
<div className="detail-item settings-section">
  <h3>13. Logout</h3>
  <p>Sign out of your MeetingMind account.</p>
  <p>You will need to log in again to access MeetingMind.</p>

  <button
    type="button"
    className="primary-button"
    onClick={handleLogout}
  >
    Logout
  </button>
</div>


    {/* 14. SETTINGS INFORMATION */}
    <div className="detail-item settings-section">
      <h3>14. Settings Information</h3>
      <p>Review your application preferences and configuration.</p>
      <p>Changes to supported preferences are currently managed in this session.</p>
      <p>Some advanced options require backend integration before they can be applied.</p>
    </div>
  </section>
)}


        <footer>
          © 2026 MeetingMind | AI-Powered Meeting Management
          {lastUpdated && <span>Last updated: {lastUpdated.toLocaleTimeString()}</span>}
        </footer>
      </main>
    </div>
  )
}

export default App







