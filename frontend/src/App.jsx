import React, {useEffect, useRef, useState} from 'react';
import {
    Activity,
    AlertCircle,
    BarChart3,
    Book,
    Brain,
    Calendar,
    ChevronRight,
    Frown,
    Heart,
    Meh,
    Menu,
    Moon,
    Phone,
    Send,
    Settings,
    Smile,
    Sun,
    TrendingUp,
    X
} from 'lucide-react';
import {Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis} from 'recharts';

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
  }
};

// Mood Tracker Component
function MoodTracker({ onMoodLogged }) {
  const [selectedMood, setSelectedMood] = useState(null);
  const [moodScore, setMoodScore] = useState(5);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showInsight, setShowInsight] = useState(false);
  const [insight, setInsight] = useState('');

  const moods = [
    { label: 'happy', icon: Smile, color: 'text-green-500' },
    { label: 'neutral', icon: Meh, color: 'text-yellow-500' },
    { label: 'sad', icon: Frown, color: 'text-blue-500' },
    { label: 'anxious', icon: AlertCircle, color: 'text-purple-500' }
  ];

  const handleSubmit = async () => {
    if (!selectedMood) return;

    setIsSubmitting(true);
    try {
      const response = await api.logMood(moodScore, selectedMood, notes);
      setInsight(response.insight);
      setShowInsight(true);
      if (onMoodLogged) onMoodLogged();

      // Reset after 3 seconds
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
    <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
      <h3 className="text-2xl font-bold mb-6 text-gray-800">How are you feeling today?</h3>

      <div className="grid grid-cols-4 gap-4 mb-6">
        {moods.map(mood => {
          const Icon = mood.icon;
          return (
            <button
              key={mood.label}
              onClick={() => setSelectedMood(mood.label)}
              className={`p-4 rounded-xl border-2 transition-all transform hover:scale-105 ${
                selectedMood === mood.label 
                  ? 'border-primary-500 bg-primary-50' 
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <Icon className={`w-8 h-8 mx-auto ${mood.color}`} />
              <p className="mt-2 text-sm font-medium capitalize">{mood.label}</p>
            </button>
          );
        })}
      </div>

      {selectedMood && (
        <div className="space-y-4 animate-fadeIn">
          <div>
            <label className="block text-sm font-medium mb-2">Mood Intensity (1-10)</label>
            <input
              type="range"
              min="1"
              max="10"
              value={moodScore}
              onChange={(e) => setMoodScore(e.target.value)}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>Low</span>
              <span className="font-bold text-primary-600">{moodScore}</span>
              <span>High</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Notes (optional)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What's on your mind?"
              className="w-full p-3 border rounded-lg resize-none h-20 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="w-full bg-primary-600 text-white py-3 rounded-lg hover:bg-primary-700 transition-colors font-medium disabled:opacity-50"
          >
            {isSubmitting ? 'Logging...' : 'Log Mood'}
          </button>
        </div>
      )}

      {showInsight && (
        <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200 animate-fadeIn">
          <p className="text-sm text-blue-800">{insight}</p>
        </div>
      )}
    </div>
  );
}

// Chat Interface Component
function ChatInterface() {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Hello! I'm Empatho, your mental health companion. How are you feeling today? I'm here to listen and support you." }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [resources, setResources] = useState([]);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMessage = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await api.chat(input, sessionId);

      if (!sessionId) setSessionId(response.session_id);

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: response.response,
        mood: response.detected_mood,
        isCrisis: response.is_crisis
      }]);

      if (response.resources && response.resources.length > 0) {
        setResources(response.resources);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: "I'm having trouble connecting right now. Please try again in a moment."
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-2xl shadow-xl">
      {/* Chat Header */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-700 text-white p-6 rounded-t-2xl">
        <div className="flex items-center space-x-3">
          <Brain className="w-8 h-8" />
          <div>
            <h2 className="text-2xl font-bold">Empatho Chat</h2>
            <p className="text-primary-100 text-sm">Your safe space to talk</p>
          </div>
        </div>
      </div>

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`max-w-[70%] ${
              message.role === 'user' 
                ? 'bg-primary-600 text-white' 
                : 'bg-white border border-gray-200'
            } rounded-2xl p-4 shadow-sm`}>
              {message.role === 'assistant' && (
                <div className="flex items-center space-x-2 mb-2">
                  <Brain className="w-5 h-5 text-primary-600" />
                  <span className="text-sm font-medium text-gray-600">Empatho</span>
                </div>
              )}
              <p className={`${message.role === 'user' ? 'text-white' : 'text-gray-800'}`}>
                {message.content}
              </p>
              {message.isCrisis && (
                <div className="mt-3 p-3 bg-red-50 rounded-lg border border-red-200">
                  <div className="flex items-center space-x-2 text-red-700">
                    <Phone className="w-5 h-5" />
                    <span className="font-bold">Crisis Support Available 24/7</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center space-x-2">
                <Brain className="w-5 h-5 text-primary-600 animate-pulse" />
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                </div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Resources Bar */}
      {resources.length > 0 && (
        <div className="px-6 py-3 bg-blue-50 border-t border-blue-100">
          <p className="text-sm font-medium text-blue-900 mb-2">Helpful Resources:</p>
          <div className="flex space-x-2 overflow-x-auto">
            {resources.map(resource => (
              <a
                key={resource.id}
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-shrink-0 px-3 py-2 bg-white rounded-lg border border-blue-200 hover:border-blue-400 transition-colors"
              >
                <p className="text-xs font-medium text-blue-900">{resource.title}</p>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="p-4 border-t border-gray-200">
        <div className="flex space-x-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type your message here..."
            className="flex-1 p-3 border border-gray-300 rounded-xl resize-none h-12 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            rows="1"
          />
          <button
            onClick={sendMessage}
            disabled={isLoading || !input.trim()}
            className="bg-primary-600 text-white p-3 rounded-xl hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

// Dashboard Component
function Dashboard() {
  const [moodHistory, setMoodHistory] = useState([]);
  const [moodStats, setMoodStats] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState(7);

  useEffect(() => {
    loadDashboardData();
  }, [selectedPeriod]);

  const loadDashboardData = async () => {
    try {
      const [history, stats] = await Promise.all([
        api.getMoodHistory(selectedPeriod),
        api.getMoodStats()
      ]);

      // Transform data for chart
      const chartData = history.map(entry => ({
        date: new Date(entry.timestamp).toLocaleDateString(),
        mood: entry.mood_score,
        label: entry.mood_label
      })).reverse();

      setMoodHistory(chartData);
      setMoodStats(stats);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  };

  const getMoodColor = (score) => {
    if (score >= 7) return '#10b981';
    if (score >= 5) return '#f59e0b';
    if (score >= 3) return '#3b82f6';
    return '#ef4444';
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-6 shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <Activity className="w-8 h-8 text-primary-600" />
            <span className="text-2xl font-bold text-gray-800">
              {moodStats?.average_mood || '0.0'}
            </span>
          </div>
          <p className="text-sm text-gray-600">Average Mood</p>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <TrendingUp className="w-8 h-8 text-green-600" />
            <span className="text-2xl font-bold text-gray-800 capitalize">
              {moodStats?.trend || 'stable'}
            </span>
          </div>
          <p className="text-sm text-gray-600">Mood Trend</p>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <Heart className="w-8 h-8 text-red-600" />
            <span className="text-2xl font-bold text-gray-800 capitalize">
              {moodStats?.most_common_mood || 'neutral'}
            </span>
          </div>
          <p className="text-sm text-gray-600">Most Common Mood</p>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <Calendar className="w-8 h-8 text-blue-600" />
            <span className="text-2xl font-bold text-gray-800">
              {moodStats?.total_logs || 0}
            </span>
          </div>
          <p className="text-sm text-gray-600">Total Logs</p>
        </div>
      </div>

      {/* Mood Chart */}
      <div className="bg-white rounded-xl p-6 shadow-lg">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-gray-800">Mood Trends</h3>
          <div className="flex space-x-2">
            {[7, 14, 30].map(days => (
              <button
                key={days}
                onClick={() => setSelectedPeriod(days)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  selectedPeriod === days
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {days}d
              </button>
            ))}
          </div>
        </div>

        {moodHistory.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={moodHistory}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis
                dataKey="date"
                stroke="#6b7280"
                style={{ fontSize: '12px' }}
              />
              <YAxis
                domain={[0, 10]}
                stroke="#6b7280"
                style={{ fontSize: '12px' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px'
                }}
              />
              <Area
                type="monotone"
                dataKey="mood"
                stroke="#0ea5e9"
                strokeWidth={2}
                fill="url(#colorMood)"
              />
              <defs>
                <linearGradient id="colorMood" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                </linearGradient>
              </defs>
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex items-center justify-center h-64 text-gray-500">
            <p>No mood data available. Start tracking your mood!</p>
          </div>
        )}
      </div>
    </div>
  );
}

// Resources Component
function Resources() {
  const [resources, setResources] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const categories = [
    { id: 'article', label: 'Articles', icon: Book, color: 'bg-blue-500' },
    { id: 'exercise', label: 'Exercises', icon: Activity, color: 'bg-green-500' },
    { id: 'hotline', label: 'Hotlines', icon: Phone, color: 'bg-red-500' },
    { id: 'video', label: 'Videos', icon: Activity, color: 'bg-purple-500' }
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
      {/* Category Filter */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {categories.map(category => {
          const Icon = category.icon;
          return (
            <button
              key={category.id}
              onClick={() => setSelectedCategory(
                selectedCategory === category.id ? null : category.id
              )}
              className={`p-4 rounded-xl border-2 transition-all ${
                selectedCategory === category.id
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-gray-200 hover:border-gray-300 bg-white'
              }`}
            >
              <div className={`w-12 h-12 ${category.color} rounded-lg flex items-center justify-center mx-auto mb-2`}>
                <Icon className="w-6 h-6 text-white" />
              </div>
              <p className="text-sm font-medium">{category.label}</p>
            </button>
          );
        })}
      </div>

      {/* Resources List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {isLoading ? (
          <div className="col-span-2 text-center py-8">
            <div className="animate-spin w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading resources...</p>
          </div>
        ) : resources.length > 0 ? (
          resources.map(resource => (
            <div key={resource.id} className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition-shadow">
              <div className="flex justify-between items-start mb-3">
                <h4 className="text-lg font-semibold text-gray-800">{resource.title}</h4>
                <span className="px-2 py-1 bg-primary-100 text-primary-700 text-xs rounded-full">
                  {resource.category}
                </span>
              </div>
              <p className="text-gray-600 mb-4">{resource.description}</p>
              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-2 text-primary-600 hover:text-primary-700 font-medium"
              >
                <span>Access Resource</span>
                <ChevronRight className="w-4 h-4" />
              </a>
            </div>
          ))
        ) : (
          <div className="col-span-2 text-center py-8 text-gray-500">
            <Book className="w-12 h-12 mx-auto mb-2 text-gray-300" />
            <p>No resources available</p>
          </div>
        )}
      </div>
    </div>
  );
}

// Main App Component
export default function App() {
  const [activeTab, setActiveTab] = useState('chat');
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);

  const tabs = [
    { id: 'chat', label: 'Chat', icon: Brain },
    { id: 'mood', label: 'Mood Tracker', icon: Heart },
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'resources', label: 'Resources', icon: Book }
  ];

  const handleMoodLogged = () => {
    // Optionally refresh dashboard data
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
      {/* Navigation Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex items-center space-x-3">
              <Brain className="w-8 h-8 text-primary-600" />
              <h1 className="text-xl font-bold text-gray-800">Empatho</h1>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex space-x-1">
              {tabs.map(tab => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-4 py-2 rounded-lg flex items-center space-x-2 transition-colors ${
                      activeTab === tab.id
                        ? 'bg-primary-100 text-primary-700'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="font-medium">{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* User Actions */}
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setIsDarkMode(!isDarkMode)}
                className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>

              <button className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
                <Settings className="w-5 h-5" />
              </button>

              <button className="md:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
                      onClick={() => setShowMobileMenu(!showMobileMenu)}>
                {showMobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation */}
        {showMobileMenu && (
          <div className="md:hidden border-t border-gray-200">
            <nav className="px-4 py-2 space-y-1">
              {tabs.map(tab => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id);
                      setShowMobileMenu(false);
                    }}
                    className={`w-full px-4 py-2 rounded-lg flex items-center space-x-2 transition-colors ${
                      activeTab === tab.id
                        ? 'bg-primary-100 text-primary-700'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="font-medium">{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-fadeIn">
          {activeTab === 'chat' && (
            <div className="h-[calc(100vh-8rem)]">
              <ChatInterface />
            </div>
          )}

          {activeTab === 'mood' && (
            <MoodTracker onMoodLogged={handleMoodLogged} />
          )}

          {activeTab === 'dashboard' && (
            <Dashboard />
          )}

          {activeTab === 'resources' && (
            <Resources />
          )}
        </div>
      </main>
    </div>
  );
}