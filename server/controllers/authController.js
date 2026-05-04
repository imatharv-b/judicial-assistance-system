const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const supabase = require('../supabaseClient');

// Generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'secret123', { expiresIn: '7d' });
};

// POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const { username, password, role, fullName, courtId } = req.body;

    if (!username || !password || !role || !courtId) {
      return res.status(400).json({ message: 'Username, password, role, and court are required' });
    }

    if (!['clerk', 'judge'].includes(role)) {
      return res.status(400).json({ message: 'Role must be clerk or judge' });
    }

    const { data: existingUser } = await supabase.from('users').select('id').eq('username', username).single();
    if (existingUser) {
      return res.status(400).json({ message: 'Username already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const { data: user, error } = await supabase
      .from('users')
      .insert([{ 
        username, 
        password: hashedPassword, 
        role, 
        full_name: fullName || username,
        court_id: courtId
      }])
      .select('*, court:courts(*)')
      .single();

    if (error) throw error;

    res.status(201).json({
      _id: user.id,
      username: user.username,
      role: user.role,
      fullName: user.full_name,
      courtId: user.court_id,
      court: user.court,
      token: generateToken(user.id)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { username, password, role, courtId } = req.body;

    if (!username || !password || !role) {
      return res.status(400).json({ message: 'Username, password, and role are required' });
    }

    let query = supabase
      .from('users')
      .select('*, court:courts(*)')
      .eq('username', username);

    const { data: user, error } = await query.single();

    if (error || !user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (user.role !== role) {
      return res.status(401).json({ message: 'Invalid role selected for this user' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Auto-migrate legacy users who don't have a court_id assigned
    if (!user.court_id && courtId) {
      await supabase.from('users').update({ court_id: courtId }).eq('id', user.id);
      user.court_id = courtId;
      const { data: updatedCourt } = await supabase.from('courts').select('*').eq('id', courtId).single();
      user.court = updatedCourt;
    }

    res.json({
      _id: user.id,
      username: user.username,
      role: user.role,
      fullName: user.full_name,
      courtId: user.court_id,
      court: user.court,
      token: generateToken(user.id)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/auth/me
exports.getMe = async (req, res) => {
  res.json(req.user);
};

// GET /api/auth/courts — List all courts (public)
exports.getCourts = async (req, res) => {
  try {
    const { data: courts, error } = await supabase
      .from('courts')
      .select('*')
      .order('name');
    
    if (error) throw error;
    res.json(courts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
