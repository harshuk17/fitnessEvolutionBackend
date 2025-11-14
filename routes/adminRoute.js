const express=require('express')
const {createTrainer} = require("../controllers/adminController.js")
const { authMiddleware, adminOnlyMiddleware } =require('../middlewares/authMiddleware.js');
const { getAllUsers } = require('../controllers/User.js');

const router = express.Router();

// It is protected by BOTH middlewares.
// 1. authMiddleware runs first to check if the user is logged in.
// 2. adminOnlyMiddleware runs next to check if the logged-in user is an admin.
router.post('/create-trainer',authMiddleware, adminOnlyMiddleware, createTrainer);  

router.get('/users',authMiddleware,adminOnlyMiddleware,getAllUsers)

module.exports = router ;
