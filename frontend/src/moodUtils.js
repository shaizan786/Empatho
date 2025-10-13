export const getMoodEmoji = (mood) => {
  const moodEmojis = {
    happy: '😊',
    sad: '😢',
    anxious: '😰',
    angry: '😠',
    neutral: '😐',
    excited: '🤩',
    tired: '😴',
    stressed: '😫',
    calm: '😌',
    depressed: '😞'
  };

  return moodEmojis[mood] || '😐';
};

export const getMoodColor = (mood) => {
  const moodColors = {
    happy: 'green',
    sad: 'blue',
    anxious: 'purple',
    angry: 'red',
    neutral: 'yellow',
    excited: 'pink',
    tired: 'gray',
    stressed: 'orange',
    calm: 'teal',
    depressed: 'indigo'
  };

  return moodColors[mood] || 'gray';
};

export const getMoodGradient = (mood) => {
  const moodGradients = {
    happy: 'from-green-400 to-green-600',
    sad: 'from-blue-400 to-blue-600',
    anxious: 'from-purple-400 to-purple-600',
    angry: 'from-red-400 to-red-600',
    neutral: 'from-yellow-400 to-yellow-600',
    excited: 'from-pink-400 to-pink-600',
    tired: 'from-gray-400 to-gray-600',
    stressed: 'from-orange-400 to-orange-600',
    calm: 'from-teal-400 to-teal-600',
    depressed: 'from-indigo-400 to-indigo-600'
  };

  return moodGradients[mood] || 'from-gray-400 to-gray-600';
};

export const getMoodMessage = (score) => {
  if (score >= 8) return "You're feeling great! Keep it up! 🌟";
  if (score >= 6) return "You're doing well! 👍";
  if (score >= 4) return "Things are okay. Take care of yourself. 💙";
  if (score >= 2) return "It's a tough day. Be kind to yourself. 🤗";
  return "Remember, it's okay not to be okay. Reach out for support. ❤️";
};

export const formatMoodDate = (date) => {
  const moodDate = new Date(date);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (moodDate.toDateString() === today.toDateString()) {
    return 'Today';
  } else if (moodDate.toDateString() === yesterday.toDateString()) {
    return 'Yesterday';
  } else {
    return moodDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: moodDate.getFullYear() !== today.getFullYear() ? 'numeric' : undefined
    });
  }
};

export const calculateMoodStreak = (moodLogs) => {
  if (!moodLogs || moodLogs.length === 0) return 0;

  let streak = 1;
  const sortedLogs = [...moodLogs].sort((a, b) =>
    new Date(b.timestamp) - new Date(a.timestamp)
  );

  for (let i = 0; i < sortedLogs.length - 1; i++) {
    const current = new Date(sortedLogs[i].timestamp);
    const next = new Date(sortedLogs[i + 1].timestamp);
    const diffDays = Math.floor((current - next) / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
};

export const getMoodTrend = (moodLogs, days = 7) => {
  if (!moodLogs || moodLogs.length < 2) return 'stable';

  const recentLogs = moodLogs.slice(0, days);
  const olderLogs = moodLogs.slice(days, days * 2);

  if (olderLogs.length === 0) return 'stable';

  const recentAvg = recentLogs.reduce((sum, log) => sum + log.mood_score, 0) / recentLogs.length;
  const olderAvg = olderLogs.reduce((sum, log) => sum + log.mood_score, 0) / olderLogs.length;

  const diff = recentAvg - olderAvg;

  if (diff > 0.5) return 'improving';
  if (diff < -0.5) return 'declining';
  return 'stable';
};

export const getMoodInsight = (moodLogs) => {
  if (!moodLogs || moodLogs.length === 0) {
    return "Start tracking your mood to get personalized insights!";
  }

  const avgScore = moodLogs.reduce((sum, log) => sum + log.mood_score, 0) / moodLogs.length;
  const trend = getMoodTrend(moodLogs);
  const streak = calculateMoodStreak(moodLogs);

  let insight = "";

  if (streak >= 7) {
    insight += `Great job maintaining a ${streak}-day tracking streak! `;
  }

  if (trend === 'improving') {
    insight += "Your mood has been improving lately. Keep up the positive momentum! 🌈";
  } else if (trend === 'declining') {
    insight += "Your mood seems to be declining. Consider reaching out to a friend or professional for support. 💙";
  } else {
    insight += "Your mood has been stable. Continue monitoring your emotional well-being. 🌟";
  }

  return insight;
};
