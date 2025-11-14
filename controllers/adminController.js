const User = require('../models/User');
const bcrypt = require('bcryptjs');


/**
 * @desc    Admin creates a new user with the 'trainer' role
 * @route   POST /api/admin/create-trainer
 * @access  Private/Admin
 */
const createTrainer = async (req, res) => {
  const { fullName, email, password } = req.body;

  try {
    // 1. Check if user already exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'A user with this email already exists' });
    }

    // 2. Hash the password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 3. Create the user with the role hardcoded to 'trainer'
    const newUser = await User.create({
      fullName,
      email,
      password: hashedPassword,
      role: 'trainer', // <-- This is the key part
    });

    if (newUser) {
      // Don't send a token back. The admin doesn't need to log in as the new trainer.
      // Just send back the created user object.
      res.status(201).json({
        _id: newUser._id,
        fullName: newUser.fullName,
        email: newUser.email,
        role: newUser.role,
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

const getAllUsers = async (req, res) => {
  try {
    // Find all users and exclude their passwords from the result.
    const users = await User.find({}).select('-password');
    res.status(200).json(users);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};
module.exports = {
  createTrainer,
  getAllUsers
};
