// Ported from Base44 oracleData (dharma only)
export const dharmaQuestions = [
  {
    id: 1,
    question: "When you feel most alive, you are...",
    options: [
      { text: "Teaching, explaining, or helping others understand something", archetype: "Teacher" },
      { text: "Creating, making, or expressing something new", archetype: "Creator" },
      { text: "Healing, nurturing, or supporting someone in pain", archetype: "Healer" },
      { text: "Leading, organizing, or inspiring others into action", archetype: "Leader" },
      { text: "Protecting, advocating, or standing up for what's right", archetype: "Warrior" },
      { text: "Seeing patterns, receiving visions, or channeling wisdom", archetype: "Visionary" },
      { text: "Caring for, connecting, or creating family and community", archetype: "Nurturer" },
    ],
  },
  {
    id: 2,
    question: "Friends and people who know you well would say your greatest gift is...",
    options: [
      { text: "Your ability to explain complex things simply and clearly", archetype: "Teacher" },
      { text: "Your originality, taste, and creative vision", archetype: "Creator" },
      { text: "Your compassion and ability to make people feel safe", archetype: "Healer" },
      { text: "Your ability to rally people and get things done", archetype: "Leader" },
      { text: "Your courage and conviction — you don't back down", archetype: "Warrior" },
      { text: "Your intuition and ability to see what others miss", archetype: "Visionary" },
      { text: "Your warmth — people feel held and loved around you", archetype: "Nurturer" },
    ],
  },
  {
    id: 3,
    question: "The kind of contribution that would make your life feel meaningful is...",
    options: [
      { text: "Passing on wisdom that transforms how people think", archetype: "Teacher" },
      { text: "Creating works of beauty that move or inspire people", archetype: "Creator" },
      { text: "Alleviating suffering and restoring wellbeing", archetype: "Healer" },
      { text: "Building something lasting that changes many lives", archetype: "Leader" },
      { text: "Fighting for justice or protecting the vulnerable", archetype: "Warrior" },
      { text: "Illuminating a new path or possibility for humanity", archetype: "Visionary" },
      { text: "Raising a thriving family or building a loving community", archetype: "Nurturer" },
    ],
  },
  {
    id: 4,
    question: "When you enter a room or group, you naturally...",
    options: [
      { text: "Start conversations and ask questions to understand people", archetype: "Teacher" },
      { text: "Notice the aesthetics and how things could be more beautiful", archetype: "Creator" },
      { text: "Scan for who might be struggling and gravitate toward them", archetype: "Healer" },
      { text: "Take stock of what needs doing and start organizing", archetype: "Leader" },
      { text: "Sense what's wrong or unfair and feel moved to address it", archetype: "Warrior" },
      { text: "Tune into the energy and read what's beneath the surface", archetype: "Visionary" },
      { text: "Make sure everyone feels included and welcomed", archetype: "Nurturer" },
    ],
  },
  {
    id: 5,
    question: "Which of these activities energizes you most deeply?",
    options: [
      { text: "Writing, speaking, mentoring, or tutoring", archetype: "Teacher" },
      { text: "Making art, music, design, writing, or crafting", archetype: "Creator" },
      { text: "Counseling, therapy, bodywork, or caregiving", archetype: "Healer" },
      { text: "Strategizing, managing teams, or building ventures", archetype: "Leader" },
      { text: "Activism, debate, athletics, or any form of challenge", archetype: "Warrior" },
      { text: "Meditation, divination, research, or deep contemplation", archetype: "Visionary" },
      { text: "Cooking, hosting, parenting, or community care", archetype: "Nurturer" },
    ],
  },
  {
    id: 6,
    question: "When you dream of your ideal life's work, it looks like...",
    options: [
      { text: "A classroom, stage, podcast, or any place where you share knowledge", archetype: "Teacher" },
      { text: "A studio, stage, or screen — somewhere your creations live", archetype: "Creator" },
      { text: "A healing space — clinic, retreat, or practice where people transform", archetype: "Healer" },
      { text: "A company, movement, or institution you've built", archetype: "Leader" },
      { text: "A cause you've championed that changed the world", archetype: "Warrior" },
      { text: "A body of work — prophecy, philosophy, or breakthrough discovery", archetype: "Visionary" },
      { text: "A thriving home and circle of beloved people you've cared for", archetype: "Nurturer" },
    ],
  },
  {
    id: 7,
    question: "What quality do you most want to be remembered for?",
    options: [
      { text: "Wisdom — for the clarity and insight you gave others", archetype: "Teacher" },
      { text: "Beauty — for the art and meaning you brought into the world", archetype: "Creator" },
      { text: "Compassion — for the healing and comfort you offered", archetype: "Healer" },
      { text: "Impact — for what you built and how many lives you changed", archetype: "Leader" },
      { text: "Courage — for standing up when others wouldn't", archetype: "Warrior" },
      { text: "Vision — for seeing what was possible before anyone else", archetype: "Visionary" },
      { text: "Love — for the devotion and care you gave freely", archetype: "Nurturer" },
    ],
  },
];

export const dharmaContent = {
  Teacher: {
    name: "The Teacher",
    symbol: "📜",
    mantra: "Through my understanding, others find their way",
    description:
      "Your Dharma is to illuminate. The Teacher carries the sacred responsibility of translating wisdom into understanding — of bridging the gap between knowledge and lived experience. You came into this life to share what you know, to awaken curiosity in others, and to guide seekers toward their own truths. Whether in a classroom, on a stage, or in quiet conversation, you leave people changed.",
    callings: ["Educator", "Coach", "Author", "Speaker", "Mentor", "Philosopher", "Spiritual guide"],
    inspiration:
      "Every great teacher was first a devoted student. Your greatest lessons will come from your deepest wounds — and your greatest gift will be showing others how you healed.",
  },
  Creator: {
    name: "The Creator",
    symbol: "🎨",
    mantra: "Through my hands, the invisible becomes visible",
    description:
      "Your Dharma is to make. The Creator channels the formless into form — turning feeling into music, vision into art, idea into story. You are here to be a conduit for beauty, meaning, and expression. The world needs your particular perspective, your specific aesthetic, your unique inner world made manifest. To create is not your hobby — it is your spiritual practice and your service.",
    callings: ["Artist", "Musician", "Writer", "Designer", "Filmmaker", "Architect", "Chef", "Dancer"],
    inspiration:
      "You do not need permission to create. The muse has already chosen you. Your only job is to show up, open, and let what wants to come through you, come.",
  },
  Healer: {
    name: "The Healer",
    symbol: "🌸",
    mantra: "Through my presence, wounds become wholeness",
    description:
      "Your Dharma is to restore. The Healer sees suffering and moves toward it — not to fix, but to accompany, to hold, to help the body and soul remember their own wholeness. Your gift is presence: the capacity to make another feel truly seen and safe enough to heal. In a fragmented world, healers are sacred medicine. Your compassion is not a weakness — it is your power.",
    callings: ["Therapist", "Doctor", "Nurse", "Ayurvedic practitioner", "Energy healer", "Counselor", "Yoga teacher"],
    inspiration:
      "Your wounds are your initiation. Every place you have healed in yourself becomes a doorway through which you can reach others. Your story is the medicine.",
  },
  Leader: {
    name: "The Leader",
    symbol: "⚡",
    mantra: "Through my vision, others find the courage to rise",
    description:
      "Your Dharma is to lead. The Leader sees what is possible and calls others into it — not through force, but through clarity of vision and strength of character. You are here to build: organizations, movements, families, communities, or any container in which others can thrive. True leadership is service, and your greatest fulfillment will come when those you lead surpass you.",
    callings: ["Entrepreneur", "Executive", "Social activist", "Political leader", "Community organizer", "Life coach"],
    inspiration:
      "The world does not lack talent — it lacks leaders with integrity. Your willingness to stand in your vision, even when afraid, is exactly what this time requires.",
  },
  Warrior: {
    name: "The Warrior",
    symbol: "🗡️",
    mantra: "Through my courage, the world becomes more just",
    description:
      "Your Dharma is to protect and fight for what matters. The Warrior is not defined by aggression, but by an unshakeable commitment to truth, justice, and the defense of the vulnerable. You feel injustice in your bones and are moved to act when others look away. Your courage is a gift to a world that desperately needs people who won't back down from what is right.",
    callings: ["Activist", "Lawyer", "Athlete", "Military", "First responder", "Advocate", "Journalist"],
    inspiration:
      "Every cause worth fighting for will ask more of you than you think you have. But the Warrior does not fight to win — they fight because it is right. That is their invincibility.",
  },
  Visionary: {
    name: "The Visionary",
    symbol: "🔮",
    mantra: "Through my sight, the future becomes present",
    description:
      "Your Dharma is to see and to prophesy — not in the mystical sense alone, but in the deep human capacity to perceive what has not yet manifested. You are here to see the patterns others miss, to name what has not yet been named, and to hold the possibility of a world that has not yet arrived. The Visionary suffers in the present because they are always partially living in the future.",
    callings: ["Inventor", "Philosopher", "Prophet", "Futurist", "Researcher", "Spiritual teacher", "Scientist"],
    inspiration:
      "Do not shrink your vision to fit the understanding of your time. The greatest visionaries were called impossible — until what they saw became undeniable.",
  },
  Nurturer: {
    name: "The Nurturer",
    symbol: "🌾",
    mantra: "Through my love, all things grow",
    description:
      "Your Dharma is to tend. The Nurturer understands that love is not a feeling but a practice — a daily, devotional tending to those in their care. Whether that is children, community, garden, or soul, the Nurturer creates the conditions in which life flourishes. In a culture that glorifies achievement, the Nurturer carries the radical wisdom that care itself is the most essential work.",
    callings: ["Parent", "Homemaker", "Community builder", "Social worker", "Midwife", "Animal caregiver", "Gardener"],
    inspiration:
      "Do not let the world convince you that your work of tending is less than the work of building empires. Without the Nurturer, nothing survives. You are the root beneath every tree.",
  },
};
