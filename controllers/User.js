const User = require('../models/User');
const Schedule = require('../models/Schedule');
const Message = require('../models/Message');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

//================================================================//
//                 AUTHENTICATION CONTROLLERS                     //
//================================================================//

/**
 * @desc    Register a new user, admin, or trainer
 * @route   POST /api/v0/user/register
 * @access  Public
 */
const registerUser = async (req, res) => {
    // We only expect these from the public registration form
    const { email, password, fullName} = req.body;

    try {
        const userCount = await User.countDocuments();
        let newUser;
        let assignedRole = 'user'; // Default role

        if (userCount === 0) {
            // First user becomes the admin
            assignedRole = 'admin';
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists' });
        }
        
        newUser = new User({
            email,
            password,
            fullName,
            role: assignedRole // Use the role we determined
        });

        await newUser.save();
        const token = jwt.sign({ id: newUser._id }, process.env.JWT_SECRET);

        res.status(201).json({ token, user: newUser, message: "userCreated" });

    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

/**
 * @desc    Authenticate a user and get token
 * @route   POST /api/v0/user/login
 * @access  Public
 */
const loginUser = async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ message: 'Please provide an email and password' });
    }

    try {
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ message: 'This email is not registered' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid email or password' });
        }

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
        res.status(200).json({ token, user });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

/**
 * @desc    Verify if an email exists
 * @route   GET /api/v0/user/verify-email
 * @access  Public
 */
const verifyEmail = async (req, res) => {
    try {
        const user = await User.findOne({ email: req.query.email });
        if (user) {
            return res.status(200).json({ message: "Email verified" });
        }
        return res.status(404).json({ message: "Email not found" });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

/**
 * @desc    Change a user's password after verification
 * @route   POST /api/v0/user/change-password
 * @access  Public
 */
const changePassword = async (req, res) => {
    try {
        const user = await User.findOne({ email: req.body.email });
        if (user) {
            user.password = req.body.password;
            await user.save();
            return res.status(200).json({ message: "Password changed successfully" });
        }
        return res.status(404).json({ message: "Email not found" });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};


//================================================================//
//                   USER-SPECIFIC CONTROLLERS                    //
//================================================================//

/**
 * @desc    Get the logged-in user's details
 * @route   GET /api/v0/user/me
 * @access  Private
 */
const getUserDetails = async (req, res) => {
    try {
        const user = await User.findById(req.user._id)
            .populate({
                path: 'trainerAssigned',
                select: '-password' // Exclude password from populated trainer
            })
            .select('-password'); // Exclude password from the main user object
        res.status(200).json(user);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

/**
 * @desc    Update the logged-in user's profile
 * @route   PUT /api/v0/user/me
 * @access  Private
 */
const updateUser = async (req, res) => {
    const { fullName, gender, profileImage, age, password, email } = req.body;
    let updateFields = {};

    // Build the update object dynamically
    if (fullName) updateFields.fullName = fullName;
    if (gender) updateFields.gender = gender;
    if (profileImage) updateFields.profileImage = profileImage;
    if (age) updateFields.age = age;
    if (password) updateFields.password = password; // The 'pre-save' hook will hash it
    if (email) updateFields.email = email;

    try {
        const updatedUser = await User.findByIdAndUpdate(
            req.user._id,
            updateFields,
            { new: true, runValidators: true }
        ).select('-password');

        if (!updatedUser) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.status(200).json(updatedUser);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

/**
 * @desc    Delete the logged-in user's account and related data
 * @route   DELETE /api/v0/user/me
 * @access  Private
 */
const deleteMyAccount = async (req, res) => {
    try {
        const userIdToDelete = req.user._id;
        await User.findByIdAndDelete(userIdToDelete);
        await Schedule.deleteMany({ userId: userIdToDelete });
        await Message.deleteMany({ $or: [{ senderId: userIdToDelete }, { receiverId: userIdToDelete }] });
        res.status(200).json({ message: 'User account deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};


//================================================================//
//                  TRAINER-SPECIFIC CONTROLLERS                  //
//================================================================//

/**
 * @desc    Get all users assigned to the logged-in trainer
 * @route   GET /api/v0/user/my-clients
 * @access  Private (Trainer only)
 */
const getAllUsersUnderTrainer = async (req, res) => {
    try {
        // Add a check to ensure the user is a trainer
        if(req.user.role !== 'trainer'){
            return res.status(403).json({ message: 'Access denied. Trainers only.' });
        }
        const users = await User.find({ trainerAssigned: req.user._id }).select('-password');
        res.status(200).json(users);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};
const getAllTrainers =async(req,res)=>{
      try {
    // The database does the filtering.
    const trainers = await User.find({ role: { $regex: /^trainer$/i } }).select('-password');
    // The server only sends back the list of trainers.
    res.status(200).json(trainers);
  } catch (error) {
    console.log("error in user Controller",err)
  }
};
const getTrainerById = async (req, res) => {
  try {
    // 1. Get the ID from the request parameters
    const trainerId = req.params.id;
    console.log(`Searching for trainer with ID: ${trainerId}`); // Add this log

    // 2. Find the user in the database
    const trainer = await User.findById(trainerId).select('-password');
    
    // 3. Check if the user was found AND if they are a trainer
    if (!trainer || trainer.role !== 'trainer') {
      console.log(`Trainer with ID: ${trainerId} not found or is not a trainer.`); // Add this log
      // This is probably what's happening.
      return res.status(404).json({ message: 'Trainer not found' });
    }

    // 4. If successful, send the data back
    console.log(`Successfully found trainer: ${trainer.fullName}`); // Add this log
    res.status(200).json(trainer);

  } catch (error) {
    console.error("Error in getTrainerById:", error);
    res.status(500).json({ message: 'Server Error' });
  }
};


//================================================================//
//                    ADMIN CONTROLLERS                           //
//================================================================//

/**
 * @desc    Get all users (for admins)
 * @route   GET /api/v0/user/all
 * @access  Private (Admin only)
 */
const getAllUsers = async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied' });
        }
        const users = await User.find().select('-password');
        res.status(200).json(users);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

/**
 * @desc    Change the role of a user (by admin)
 * @route   PUT /api/v0/user/change-role/:userId
 * @access  Private (Admin only)
 */
const changeRole = async (req, res) => {
    const { role } = req.body;
    let updateFields = {};
    if (role) updateFields.role = role;

    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access is denied' });
        }
        const updatedUser = await User.findByIdAndUpdate(
            req.params.userId,
            updateFields,
            { new: true, runValidators: true }
        ).select('-password');

        if (!updatedUser) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.status(200).json(updatedUser);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

/**
 * @desc    Delete a user and their related data (by admin)
 * @route   DELETE /api/v0/user/:userId
 * @access  Private (Admin only)
 */
const deleteUser = async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access is denied' });
        }
        const userIdToDelete = req.params.userId;
        await User.findByIdAndDelete(userIdToDelete);
        await Schedule.deleteMany({ userId: userIdToDelete });
        await Message.deleteMany({ $or: [{ senderId: userIdToDelete }, { receiverId: userIdToDelete }] });
        res.status(200).json({ message: 'User deleted successfully' });
    }
    catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

/**
 * @desc    Delete all users (for development/testing by admin)
 * @route   DELETE /api/v0/user/all
 * @access  Private (Admin only)
 */
const deleteAllUsers = async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied' });
        }
        await User.deleteMany();
        res.status(200).json({ message: 'All users deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

module.exports = {
    // Auth
    registerUser,
    loginUser,
    verifyEmail,
    changePassword,

    // User
    getUserDetails,
    updateUser,
    deleteMyAccount,
    getAllTrainers,

    // Trainer
    getAllUsersUnderTrainer,
    getTrainerById,

    // Admin
    getAllUsers,
    changeRole,
    deleteUser,
    deleteAllUsers
};
