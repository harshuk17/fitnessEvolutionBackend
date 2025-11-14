const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authMiddleware = async (req, res, next) => {
  if (!req.header('Authorization')) {
    return res.status(401).json({ message: 'No token, authorization denied' });
  }
  const token = req.header('Authorization').replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ message: 'No token, authorization denied' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password');
    if (!req.user) {
      return res.status(401).json({ message: 'User not found, authorization denied' });
    }
    next();
  } catch (error) {
    res.status(401).json({ message: 'Token is not valid' });
  }
};

const adminOnlyMiddleware = (req, res, next) => {
  // This middleware assumes that 'authMiddleware' has already run and attached 'req.user'.
  // It checks if the user exists and if their role is 'admin'.
  if (req.user && req.user.role === 'admin') {
    next(); // If they are an admin, proceed to the next middleware or controller.
  } else {
    // If they are not an admin, send a "403 Forbidden" error.
    // 403 is more appropriate than 401 here, as it means "I know who you are, but you don't have permission."
    res.status(403).json({ message: 'Access Denied: Admin privileges required.' });
  }
};

module.exports = {authMiddleware,adminOnlyMiddleware};
