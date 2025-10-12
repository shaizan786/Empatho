import React, { useEffect, useRef, useState } from 'react';
import {
  Activity, AlertCircle, BarChart3, Book, Brain, Calendar,
  ChevronRight, Frown, Heart, Meh, Menu, Moon, Phone, Send,
  Settings, Smile, Sun, TrendingUp, X, Download, Filter,
  Target, Award, Zap, Clock, CheckCircle, Edit3, Trash2,
  PieChart, LineChart, Grid, List
} from 'lucide-react';
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip,
  XAxis, YAxis, BarChart as ReBarChart, Bar, PieChart as RePieChart,
  Pie, Cell, Legend
} from 'recharts';

// API Service
const API_URL = 'http://localhost:8000';

const api = {
  async chat(content, sessionId) {
    const response = await fetch(`${API_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content, session_id: sessionId })
    });
    return response.json();
  },

  async logMood(moodScore, moodLabel, notes) {
    const response = await fetch(`${API_URL}/api/mood`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mood_score: moodScore, mood_label: moodLabel, notes })
    });
    return response.json();
  },

  async getMoodHistory(days = 7) {
    const response = await fetch(`${API_URL}/api/mood/history?days=${days}`);
    return response.json();
  },

  async getMoodStats() {
    const response = await fetch(`${API_URL}/api/mood/stats`);
    return response.json();
  },

  async getResources(category) {
    const url = category ? `${API_URL}/api/resources?category=${category}` : `${API_URL}/api/resources`;
    const response = await fetch(url);
    return response.json();
  },

  async getDashboardOverview(days = 30) {
    const response = await fetch(`${API_URL}/api/dashboard/overview?days=${days}`);
    return response.json();
  },

  async getGoals(userId = 1) {
    const response = await fetch(`${API_URL}/api/goals?user_id=${userId}`);
    return response.json();
  },

  async createGoal(goalData) {
    const response = await fetch(`${API_URL}/api/goals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(goalData)
    });
    return response.json();
  },

  async updateGoalProgress(goalId, progress) {
    const response = await fetch(`${API_URL}/api/goals/${goalId}/progress`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ progress })
    });
    return response.json();
  },

  async exportData(userId = 1, days = 30) {
    const response = await fetch(`${API_URL}/api/export?user_id=${userId}&days=${days}`);
    const data = await response.json();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `empatho-data-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  }
};

// Theme Context and Provider
const ThemeContext = React.createContext();

function ThemeProvider({ children }) {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const savedTheme = localStorage.getItem('empatho-theme');
    if (savedTheme) return savedTheme === 'dark';
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
      localStorage.setItem('empatho-theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('empatho-theme', 'light');
    }
  }, [isDarkMode]);

  const toggleTheme = () => setIsDarkMode(prev => !prev);

  return (
    <ThemeContext.Provider value={{ isDarkMode, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

function useTheme() {
  const context = React.useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
}

// Theme Toggle Button Component
function ThemeToggle() {
  const { isDarkMode, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className="p-2 rounded-lg bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 transition-all duration-200 group"
      aria-label="Toggle theme"
    >
      {isDarkMode ? (
        <Sun className="w-5 h-5 text-yellow-500 group-hover:rotate-180 transition-transform duration-300" />
      ) : (
        <Moon className="w-5 h-5 text-indigo-600 group-hover:rotate-12 transition-transform duration-300" />
      )}
    </button>
  );
}

// Dashboard Component
function Dashboard() {
  const [overview, setOverview] = useState(null);
  const [timeRange, setTimeRange] = useState('30');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, [timeRange]);

  const loadDashboardData = async () => {
    setIsLoading(true);
    try {
      const data = await api.getDashboardOverview(parseInt(timeRange));
      setOverview(data);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      await api.exportData(1, parseInt(timeRange));
    } catch (error) {
      console.error('Error exporting data:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  const COLORS = ['#8b5cf6', '#ec4899', '#10b981', '#f59e0b', '#3b82f6'];

  return (
    <div className="space-y-6">
      {/* Header with controls */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              Wellness Dashboard
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Your comprehensive mental health overview
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="flex bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
              {[
                { label: '7D', value: '7' },
                { label: '30D', value: '30' },
                { label: '90D', value: '90' }
              ].map((range) => (
                <button
                  key={range.value}
                  onClick={() => setTimeRange(range.value)}
                  className={`px-4 py-2 rounded-md font-medium transition-all duration-200 ${
                    timeRange === range.value
                      ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }`}
                >
                  {range.label}
                </button>
              ))}
            </div>

            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg hover:from-purple-600 hover:to-pink-600 shadow-lg transition-all duration-200"
            >
              <Download className="w-4 h-4" />
              Export
            </button>
          </div>
        </div>
      </div>

      {/* Wellness Score Card */}
      <div className="bg-gradient-to-br from-purple-500 via-pink-500 to-blue-500 rounded-2xl shadow-xl p-8 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm opacity-90 mb-2">Overall Wellness Score</p>
            <h2 className="text-5xl font-bold mb-2">{overview?.wellness_score || 0}/100</h2>
            <p className="text-sm opacity-90">
              {overview?.wellness_score >= 80 ? 'Excellent!' :
               overview?.wellness_score >= 60 ? 'Good progress' :
               overview?.wellness_score >= 40 ? 'Keep going' : 'Stay strong'}
            </p>
          </div>
          <div className="hidden md:flex items-center justify-center w-32 h-32 bg-white/20 rounded-full backdrop-blur-sm">
            <Award className="w-16 h-16" />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
            <Heart className="w-6 h-6 mb-2" />
            <p className="text-xs opacity-80">Mood</p>
            <p className="text-lg font-bold">{overview?.mood_score || 0}%</p>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
            <Activity className="w-6 h-6 mb-2" />
            <p className="text-xs opacity-80">Consistency</p>
            <p className="text-lg font-bold">{overview?.consistency_score || 0}%</p>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
            <Target className="w-6 h-6 mb-2" />
            <p className="text-xs opacity-80">Goals</p>
            <p className="text-lg font-bold">{overview?.goal_score || 0}%</p>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
            <Brain className="w-6 h-6 mb-2" />
            <p className="text-xs opacity-80">Engagement</p>
            <p className="text-lg font-bold">{overview?.engagement_score || 0}%</p>
          </div>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          icon={TrendingUp}
          title="Mood Trend"
          value={overview?.average_mood?.toFixed(1) || '0'}
          subtitle={`${overview?.mood_change >= 0 ? '+' : ''}${overview?.mood_change || 0}% from last period`}
          color="blue"
          trend={overview?.mood_change >= 0 ? 'up' : 'down'}
        />
        <MetricCard
          icon={Calendar}
          title="Check-ins"
          value={overview?.total_logs || 0}
          subtitle={`${overview?.streak || 0} day streak`}
          color="purple"
        />
        <MetricCard
          icon={Brain}
          title="Chat Sessions"
          value={overview?.chat_sessions || 0}
          subtitle={`${overview?.avg_session_length || 0} min avg`}
          color="pink"
        />
        <MetricCard
          icon={CheckCircle}
          title="Goals Completed"
          value={`${overview?.goals_completed || 0}/${overview?.total_goals || 0}`}
          subtitle={`${overview?.goal_completion_rate || 0}% completion`}
          color="green"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Mood Distribution */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6">
          <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <PieChart className="w-5 h-5 text-purple-500" />
            Mood Distribution
          </h3>
          {overview?.mood_distribution && overview.mood_distribution.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <RePieChart>
                <Pie
                  data={overview.mood_distribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {overview.mood_distribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgb(31 41 55)',
                    border: '1px solid rgb(55 65 81)',
                    borderRadius: '0.5rem',
                    color: 'rgb(243 244 246)'
                  }}
                />
              </RePieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-500 dark:text-gray-400">
              <p>No mood data available</p>
            </div>
          )}
        </div>

        {/* Activity Heatmap */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6">
          <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Activity className="w-5 h-5 text-purple-500" />
            Activity Heatmap
          </h3>
          <ActivityHeatmap data={overview?.activity_heatmap || []} />
        </div>
      </div>

      {/* Mood Trend Chart */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6">
        <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100 flex items-center gap-2">
          <LineChart className="w-5 h-5 text-purple-500" />
          Mood Trend Analysis
        </h3>
        {overview?.mood_history && overview.mood_history.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={overview.mood_history}>
              <defs>
                <linearGradient id="colorMood" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />
              <XAxis
                dataKey="date"
                className="text-gray-600 dark:text-gray-400"
                tick={{ fill: 'currentColor' }}
              />
              <YAxis
                domain={[0, 10]}
                className="text-gray-600 dark:text-gray-400"
                tick={{ fill: 'currentColor' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgb(31 41 55)',
                  border: '1px solid rgb(55 65 81)',
                  borderRadius: '0.5rem',
                  color: 'rgb(243 244 246)'
                }}
              />
              <Area
                type="monotone"
                dataKey="mood_score"
                stroke="#8b5cf6"
                fillOpacity={1}
                fill="url(#colorMood)"
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex items-center justify-center h-64 text-gray-500 dark:text-gray-400">
            <p>Start tracking your mood to see trends</p>
          </div>
        )}
      </div>

      {/* Goals Section */}
      <GoalsTracker />

      {/* Recent Activity Timeline */}
      <RecentActivityTimeline activities={overview?.recent_activities || []} />

      {/* Insights & Recommendations */}
      <InsightsPanel insights={overview?.insights || []} />
    </div>
  );
}

// Metric Card Component
function MetricCard({ icon: Icon, title, value, subtitle, color, trend }) {
  const colorClasses = {
    blue: 'from-blue-500 to-blue-600',
    purple: 'from-purple-500 to-purple-600',
    pink: 'from-pink-500 to-pink-600',
    green: 'from-green-500 to-green-600'
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-200">
      <div className={`inline-flex p-3 rounded-lg bg-gradient-to-r ${colorClasses[color]} mb-4`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">{title}</h3>
      <p className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-1">{value}</p>
      <div className="flex items-center gap-2">
        {trend && (
          <span className={`text-sm ${trend === 'up' ? 'text-green-500' : 'text-red-500'}`}>
            {trend === 'up' ? '↑' : '↓'}
          </span>
        )}
        <p className="text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>
      </div>
    </div>
  );
}

// Activity Heatmap Component
function ActivityHeatmap({ data }) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const getColorIntensity = (value) => {
    if (value === 0) return 'bg-gray-100 dark:bg-gray-800';
    if (value <= 2) return 'bg-purple-200 dark:bg-purple-900/30';
    if (value <= 4) return 'bg-purple-400 dark:bg-purple-700/50';
    return 'bg-purple-600 dark:bg-purple-500';
  };

  return (
    <div className="space-y-2">
      {days.map((day, idx) => (
        <div key={day} className="flex items-center gap-2">
          <span className="text-xs text-gray-600 dark:text-gray-400 w-8">{day}</span>
          <div className="flex gap-1 flex-1">
            {Array.from({ length: Math.floor((data.length || 0) / 7) }).map((_, weekIdx) => {
              const dataPoint = data[idx * 4 + weekIdx] || { value: 0 };
              return (
                <div
                  key={weekIdx}
                  className={`h-6 flex-1 rounded ${getColorIntensity(dataPoint.value)} cursor-pointer hover:opacity-80 transition-opacity`}
                  title={`${dataPoint.value} activities`}
                />
              );
            })}
          </div>
        </div>
      ))}
      <div className="flex items-center gap-2 mt-4 text-xs text-gray-600 dark:text-gray-400">
        <span>Less</span>
        <div className="flex gap-1">
          <div className="w-4 h-4 rounded bg-gray-100 dark:bg-gray-800" />
          <div className="w-4 h-4 rounded bg-purple-200 dark:bg-purple-900/30" />
          <div className="w-4 h-4 rounded bg-purple-400 dark:bg-purple-700/50" />
          <div className="w-4 h-4 rounded bg-purple-600 dark:bg-purple-500" />
        </div>
        <span>More</span>
      </div>
    </div>
  );
}
// Goals Tracker Component
function GoalsTracker() {
  const [goals, setGoals] = useState([]);
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [newGoal, setNewGoal] = useState({ title: '', target_date: '', category: 'wellness' });

  useEffect(() => {
    loadGoals();
  }, []);

  const loadGoals = async () => {
    try {
      const data = await api.getGoals();
      setGoals(data);
    } catch (error) {
      console.error('Error loading goals:', error);
    }
  };

  const handleAddGoal = async () => {
    if (!newGoal.title || !newGoal.target_date) return;
    try {
      await api.createGoal(newGoal);
      setNewGoal({ title: '', target_date: '', category: 'wellness' });
      setShowAddGoal(false);
      loadGoals();
    } catch (error) {
      console.error('Error adding goal:', error);
    }
  };

  const handleUpdateProgress = async (goalId, currentProgress) => {
    const newProgress = Math.min(currentProgress + 10, 100);
    try {
      await api.updateGoalProgress(goalId, newProgress);
      loadGoals();
    } catch (error) {
      console.error('Error updating progress:', error);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
          <Target className="w-5 h-5 text-purple-500" />
          Wellness Goals
        </h3>
        <button
          onClick={() => setShowAddGoal(!showAddGoal)}
          className="px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg text-sm hover:from-purple-600 hover:to-pink-600 transition-all duration-200"
        >
          + Add Goal
        </button>
      </div>

      {showAddGoal && (
        <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg animate-fadeIn">
          <input
            type="text"
            placeholder="Goal title..."
            value={newGoal.title}
            onChange={(e) => setNewGoal({ ...newGoal, title: e.target.value })}
            className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg mb-3 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
          />
          <div className="flex gap-3">
            <input
              type="date"
              value={newGoal.target_date}
              onChange={(e) => setNewGoal({ ...newGoal, target_date: e.target.value })}
              className="flex-1 p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            />
            <select
              value={newGoal.category}
              onChange={(e) => setNewGoal({ ...newGoal, category: e.target.value })}
              className="flex-1 p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            >
              <option value="wellness">Wellness</option>
              <option value="mood">Mood</option>
              <option value="exercise">Exercise</option>
              <option value="social">Social</option>
            </select>
          </div>
          <div className="flex gap-3 mt-3">
            <button
              onClick={handleAddGoal}
              className="flex-1 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600"
            >
              Save Goal
            </button>
            <button
              onClick={() => setShowAddGoal(false)}
              className="flex-1 py-2 bg-gray-300 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-400 dark:hover:bg-gray-600"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {goals.length > 0 ? (
          goals.map((goal) => (
            <div key={goal.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-gray-100">{goal.title}</h4>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Due: {new Date(goal.target_date).toLocaleDateString()}
                  </p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                  goal.progress >= 100 
                    ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                    : 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400'
                }`}>
                  {goal.progress >= 100 ? 'Completed' : 'In Progress'}
                </span>
              </div>

              <div className="mb-2">
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600 dark:text-gray-400">Progress</span>
                  <span className="font-medium text-gray-900 dark:text-gray-100">{goal.progress}%</span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${goal.progress}%` }}
                  />
                </div>
              </div>

              {goal.progress < 100 && (
                <button
                  onClick={() => handleUpdateProgress(goal.id, goal.progress)}
                  className="w-full mt-2 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 text-sm"
                >
                  Update Progress
                </button>
              )}
            </div>
          ))
        ) : (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            <Target className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No goals yet. Create your first wellness goal!</p>
          </div>
        )}
      </div>
    </div>
  );
}

// Recent Activity Timeline Component
function RecentActivityTimeline({ activities }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6">
      <h3 className="text-lg font-semibold mb-6 text-gray-900 dark:text-gray-100 flex items-center gap-2">
        <Clock className="w-5 h-5 text-purple-500" />
        Recent Activity
      </h3>

      <div className="space-y-4">
        {activities && activities.length > 0 ? (
          activities.map((activity, idx) => (
            <div key={idx} className="flex gap-4 animate-fadeIn" style={{ animationDelay: `${idx * 50}ms` }}>
              <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
                activity.type === 'mood' ? 'bg-purple-100 dark:bg-purple-900/30' :
                activity.type === 'chat' ? 'bg-blue-100 dark:bg-blue-900/30' :
                activity.type === 'goal' ? 'bg-green-100 dark:bg-green-900/30' :
                'bg-pink-100 dark:bg-pink-900/30'
              }`}>
                {activity.type === 'mood' && <Heart className="w-5 h-5 text-purple-500" />}
                {activity.type === 'chat' && <Brain className="w-5 h-5 text-blue-500" />}
                {activity.type === 'goal' && <Target className="w-5 h-5 text-green-500" />}
                {activity.type === 'resource' && <Book className="w-5 h-5 text-pink-500" />}
              </div>

              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{activity.title}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{activity.description}</p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                  {new Date(activity.timestamp).toLocaleString()}
                </p>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No recent activity</p>
          </div>
        )}
      </div>
    </div>
  );
}

// Insights Panel Component
function InsightsPanel({ insights }) {
  return (
    <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-2xl shadow-xl p-6 border border-purple-200 dark:border-purple-800">
      <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100 flex items-center gap-2">
        <Zap className="w-5 h-5 text-yellow-500" />
        Personalized Insights
      </h3>

      <div className="space-y-3">
        {insights && insights.length > 0 ? (
          insights.map((insight, idx) => (
            <div
              key={idx}
              className="bg-white dark:bg-gray-800 rounded-lg p-4 border-l-4 border-purple-500 animate-fadeIn"
              style={{ animationDelay: `${idx * 100}ms` }}
            >
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-1">{insight.title}</p>
              <p className="text-xs text-gray-600 dark:text-gray-400">{insight.description}</p>
            </div>
          ))
        ) : (
          <p className="text-center text-gray-500 dark:text-gray-400 py-4">
            Keep tracking your mood to receive personalized insights
          </p>
        )}
      </div>
    </div>
  );
}

// Mood Tracker Component
function MoodTracker({ onMoodLogged }) {
  const [selectedMood, setSelectedMood] = useState(null);
  const [moodScore, setMoodScore] = useState(5);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showInsight, setShowInsight] = useState(false);
  const [insight, setInsight] = useState('');

  const moods = [
    { label: 'happy', icon: Smile, color: 'text-green-500', bgLight: 'bg-green-50', bgDark: 'dark:bg-green-900/20', borderColor: 'border-green-500' },
    { label: 'neutral', icon: Meh, color: 'text-yellow-500', bgLight: 'bg-yellow-50', bgDark: 'dark:bg-yellow-900/20', borderColor: 'border-yellow-500' },
    { label: 'sad', icon: Frown, color: 'text-blue-500', bgLight: 'bg-blue-50', bgDark: 'dark:bg-blue-900/20', borderColor: 'border-blue-500' },
    { label: 'anxious', icon: AlertCircle, color: 'text-purple-500', bgLight: 'bg-purple-50', bgDark: 'dark:bg-purple-900/20', borderColor: 'border-purple-500' }
  ];

  const handleSubmit = async () => {
    if (!selectedMood) return;
    setIsSubmitting(true);
    try {
      const response = await api.logMood(moodScore, selectedMood, notes);
      setInsight(response.insight);
      setShowInsight(true);
      if (onMoodLogged) onMoodLogged();
      setTimeout(() => {
        setSelectedMood(null);
        setMoodScore(5);
        setNotes('');
        setShowInsight(false);
      }, 3000);
    } catch (error) {
      console.error('Error logging mood:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 transition-colors duration-200">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg">
            <Heart className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">How are you feeling?</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">Track your emotional wellbeing</p>
          </div>
        </div>
      </div>

      {showInsight && (
        <div className="mb-6 p-4 bg-gradient-to-r from-green-50 to-teal-50 dark:from-green-900/20 dark:to-teal-900/20 border-l-4 border-green-500 rounded-lg animate-fadeIn">
          <p className="text-sm text-gray-700 dark:text-gray-300">{insight}</p>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {moods.map((mood) => (
          <button
            key={mood.label}
            onClick={() => setSelectedMood(mood.label)}
            className={`p-4 rounded-xl border-2 transition-all duration-200 hover:scale-105 ${
              selectedMood === mood.label
                ? `${mood.borderColor} ${mood.bgLight} ${mood.bgDark} shadow-lg`
                : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 hover:border-gray-300 dark:hover:border-gray-600'
            }`}
          >
            <mood.icon className={`w-10 h-10 mx-auto mb-2 ${mood.color}`} />
            <p className={`text-sm font-medium capitalize ${
              selectedMood === mood.label ? mood.color : 'text-gray-700 dark:text-gray-300'
            }`}>
              {mood.label}
            </p>
          </button>
        ))}
      </div>

      {selectedMood && (
        <div className="space-y-4 animate-fadeIn">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Mood Intensity: {moodScore}/10
            </label>
            <input
              type="range"
              min="1"
              max="10"
              value={moodScore}
              onChange={(e) => setMoodScore(e.target.value)}
              className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
            />
            <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-1">
              <span>Low</span>
              <span>High</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Notes (Optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What's on your mind?"
              className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg resize-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500"
              rows="3"
            />
          </div>

          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="w-full py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg font-medium hover:from-purple-600 hover:to-pink-600 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl"
          >
            {isSubmitting ? 'Logging...' : 'Log Mood'}
          </button>
        </div>
      )}
    </div>
  );
}

// Chat Interface Component
function ChatInterface() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Hello! I\'m Empatho, your compassionate mental health companion. How are you feeling today?',
      timestamp: new Date()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!inputMessage.trim() || isTyping) return;

    const userMessage = {
      role: 'user',
      content: inputMessage,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsTyping(true);

    try {
      const response = await api.chat(inputMessage, sessionId);
      if (!sessionId) setSessionId(response.session_id);

      const assistantMessage = {
        role: 'assistant',
        content: response.response,
        timestamp: new Date(),
        isCrisis: response.is_crisis,
        resources: response.resources
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error sending message:', error);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'I apologize, I\'m having trouble connecting. Please try again.',
        timestamp: new Date()
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-800 rounded-2xl shadow-xl transition-colors duration-200">
      <div className="p-6 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-t-2xl">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg">
            <Brain className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Empatho</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">Your safe space to talk</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50 dark:bg-gray-900" style={{ maxHeight: '600px' }}>
        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'} animate-fadeIn`}
          >
            <div
              className={`max-w-[80%] p-4 rounded-2xl ${
                message.role === 'user'
                  ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-br-none'
                  : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-700 rounded-bl-none shadow-md'
              }`}
            >
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>

              {message.isCrisis && (
                <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <p className="text-xs font-semibold text-red-900 dark:text-red-400 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    Crisis Support Available 24/7
                  </p>
                </div>
              )}

              {message.resources && message.resources.length > 0 && (
                <div className="mt-4 space-y-2">
                  <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">Helpful Resources:</p>
                  {message.resources.map((resource, idx) => (
                    <a
                      key={idx}
                      href={resource.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block p-2 bg-purple-50 dark:bg-purple-900/20 rounded-lg text-xs text-purple-700 dark:text-purple-400 hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors"
                    >
                      {resource.title}
                    </a>
                  ))}
                </div>
              )}

              <p className="text-xs mt-2 opacity-60">
                {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
        ))}

        {isTyping && (
          <div className="flex justify-start animate-fadeIn">
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4 rounded-2xl rounded-bl-none shadow-md">
              <div className="flex space-x-2">
                <div className="w-2 h-2 bg-gray-400 dark:bg-gray-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-2 h-2 bg-gray-400 dark:bg-gray-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-2 h-2 bg-gray-400 dark:bg-gray-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        <div className="flex gap-2">
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type your message..."
            className="flex-1 p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500"
            disabled={isTyping}
          />
          <button
            onClick={handleSend}
            disabled={isTyping || !inputMessage.trim()}
            className="p-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg hover:from-purple-600 hover:to-pink-600 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

// Mood Analytics Component
function MoodAnalytics() {
  const [moodHistory, setMoodHistory] = useState([]);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [history, statsData] = await Promise.all([
        api.getMoodHistory(7),
        api.getMoodStats()
      ]);
      setMoodHistory(history);
      setStats(statsData);
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats && (
          <>
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 dark:from-blue-600 dark:to-blue-700 rounded-2xl p-6 text-white shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <TrendingUp className="w-8 h-8 opacity-80" />
              </div>
              <p className="text-3xl font-bold">{stats.average_mood?.toFixed(1) || 'N/A'}</p>
              <p className="text-sm opacity-80">Average Mood</p>
            </div>

            <div className="bg-gradient-to-br from-purple-500 to-purple-600 dark:from-purple-600 dark:to-purple-700 rounded-2xl p-6 text-white shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <Activity className="w-8 h-8 opacity-80" />
              </div>
              <p className="text-3xl font-bold capitalize">{stats.mood_trend || 'Stable'}</p>
              <p className="text-sm opacity-80">Mood Trend</p>
            </div>

            <div className="bg-gradient-to-br from-pink-500 to-pink-600 dark:from-pink-600 dark:to-pink-700 rounded-2xl p-6 text-white shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <Heart className="w-8 h-8 opacity-80" />
              </div>
              <p className="text-3xl font-bold capitalize">{stats.most_common_mood || 'N/A'}</p>
              <p className="text-sm opacity-80">Most Common Mood</p>
            </div>

            <div className="bg-gradient-to-br from-green-500 to-green-600 dark:from-green-600 dark:to-green-700 rounded-2xl p-6 text-white shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <BarChart3 className="w-8 h-8 opacity-80" />
              </div>
              <p className="text-3xl font-bold">{stats.total_logs || 0}</p>
              <p className="text-sm opacity-80">Total Logs</p>
            </div>
          </>
        )}
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 transition-colors duration-200">
        <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Mood Trend (Last 7 Days)</h3>
        {moodHistory.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={moodHistory}>
              <defs>
                <linearGradient id="colorMood" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />
              <XAxis dataKey="date" className="text-gray-600 dark:text-gray-400" />
              <YAxis domain={[0, 10]} className="text-gray-600 dark:text-gray-400" />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgb(31 41 55)',
                  border: '1px solid rgb(55 65 81)',
                  borderRadius: '0.5rem',
                  color: 'rgb(243 244 246)'
                }}
              />
              <Area
                type="monotone"
                dataKey="mood_score"
                stroke="#8b5cf6"
                fillOpacity={1}
                fill="url(#colorMood)"
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="text-center py-12 text-gray-500 dark:text-gray-400">
            <Activity className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No mood data available. Start tracking your mood!</p>
          </div>
        )}
      </div>
    </div>
  );
}

// Resources Library Component
function ResourcesLibrary() {
  const [resources, setResources] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const categories = [
    { name: 'All', value: null, icon: Book },
    { name: 'Articles', value: 'article', icon: Book },
    { name: 'Exercises', value: 'exercise', icon: Activity },
    { name: 'Hotlines', value: 'hotline', icon: Phone },
    { name: 'Videos', value: 'video', icon: Brain }
  ];

  useEffect(() => {
    loadResources();
  }, [selectedCategory]);

  const loadResources = async () => {
    setIsLoading(true);
    try {
      const data = await api.getResources(selectedCategory);
      setResources(data);
    } catch (error) {
      console.error('Error loading resources:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 transition-colors duration-200">
        <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-gray-100">Resource Library</h2>

        <div className="flex flex-wrap gap-2 mb-6">
          {categories.map((category) => (
            <button
              key={category.value || 'all'}
              onClick={() => setSelectedCategory(category.value)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
                selectedCategory === category.value
                  ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              <category.icon className="w-4 h-4" />
              {category.name}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div>
          </div>
        ) : resources.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {resources.map((resource) => (
              <div
                key={resource.id}
                className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-4 hover:shadow-lg transition-all duration-200 group"
              >
                <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                  {resource.title}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">{resource.description}</p>
                <a
                  href={resource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-medium text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300"
                >
                  Access Resource
                  <ChevronRight className="w-4 h-4" />
                </a>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-gray-500 dark:text-gray-400">
            <Book className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No resources available</p>
          </div>
        )}
      </div>
    </div>
  );
}

// Main App Component
function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [moodLogged, setMoodLogged] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const tabs = [
    { id: 'dashboard', name: 'Dashboard', icon: BarChart3 },
    { id: 'chat', name: 'Chat', icon: Brain },
    { id: 'mood', name: 'Mood Tracker', icon: Heart },
    { id: 'analytics', name: 'Analytics', icon: Activity },
    { id: 'resources', name: 'Resources', icon: Book }
  ];

  return (
    <ThemeProvider>
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 transition-colors duration-200">
        {/* Header */}
        <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700 sticky top-0 z-50 transition-colors duration-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg">
                  <Brain className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                    Empatho
                  </h1>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Mental Health Companion</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <ThemeToggle />
                <button
                  onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                  className="lg:hidden p-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600"
                >
                  {isSidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                </button>
              </div>
            </div>
          </div>
        </header>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col lg:flex-row gap-6">
            {/* Sidebar Navigation */}
            <aside className={`lg:w-64 ${isSidebarOpen ? 'block' : 'hidden lg:block'}`}>
              <nav className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-4 sticky top-24 transition-colors duration-200">
                <div className="space-y-2">
                  {tabs.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => {
                        setActiveTab(tab.id);
                        setIsSidebarOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all duration-200 ${
                        activeTab === tab.id
                          ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                      }`}
                    >
                      <tab.icon className="w-5 h-5" />
                      <span>{tab.name}</span>
                    </button>
                  ))}
                </div>

                <div className="mt-6 p-4 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-xl border border-purple-200 dark:border-purple-800">
                  <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">Crisis Support</p>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mb-3">
                    If you're in crisis, help is available 24/7
                  </p>
                  <a
                    href="tel:988"
                    className="flex items-center gap-2 text-sm font-medium text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300"
                  >
                    <Phone className="w-4 h-4" />
                    Call 988
                  </a>
                </div>
              </nav>
            </aside>

            {/* Main Content */}
            <main className="flex-1">
              {activeTab === 'dashboard' && <Dashboard />}
              {activeTab === 'chat' && <ChatInterface />}
              {activeTab === 'mood' && <MoodTracker onMoodLogged={() => setMoodLogged(!moodLogged)} />}
              {activeTab === 'analytics' && <MoodAnalytics key={moodLogged} />}
              {activeTab === 'resources' && <ResourcesLibrary />}
            </main>
          </div>
        </div>

        {/* Footer */}
        <footer className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 mt-12 transition-colors duration-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <p className="text-center text-sm text-gray-600 dark:text-gray-400">
              © 2025 Empatho. This is not a substitute for professional mental health care.
            </p>
          </div>
        </footer>
      </div>
    </ThemeProvider>
  );
}

export default App;
