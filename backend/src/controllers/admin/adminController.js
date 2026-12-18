import bcrypt from 'bcryptjs';
import AdminModel from '../../models/admin.model.js';
import jwt from 'jsonwebtoken';
import ENV from '../../config/env.js';
// Serialize admin data
// This prevents sensitive information like password
// from being sent to the frontend.
const serializeAdmin = (admin) => ({
    id: admin._id,
    firstName: admin.firstName,
    lastName: admin.lastName,
    email: admin.email,
    photo: admin.photo,
    role: admin.role,
    isActive: admin.isActive,
    createdAt: admin.createdAt,
    updatedAt: admin.updatedAt,
});

// Admin Login
const loginAdmin = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        // Validate input
        if (!email || !password) {
            return res.status(400).json({
                message: 'Email and password are required',
            });
        }

        // Find admin by email
        // +password is required because password is normally hidden
        const admin = await AdminModel.findOne({ email }).select('+password');

        // Admin not found
        if (!admin) {
            return res.status(401).json({
                message: 'Invalid email or password',
            });
        }

        // Compare entered password with hashed password
        const isMatch = await bcrypt.compare(
            password,
            admin.password
        );

        // Password incorrect
        if (!isMatch) {
            return res.status(401).json({
                message: 'Invalid email or password',
            });
        }

        // Check whether admin account is active
        if (!admin.isActive) {
            return res.status(403).json({
                message: 'Account is deactivated. Contact support.',
            });
        }

        // Create JWT token
        const token = jwt.sign(
            { id: admin._id },
            ENV.JWT_SECRET,
            {
                expiresIn: ENV.JWT_EXPIRES_IN,
            }
        );

        // Send response
        res.json({
            message: 'Admin login successful',
            token,
            admin: serializeAdmin(admin),
        });
    } catch (error) {
        next(error);
    }

};

const getMe = async (req, res, next) => {
    try {
        const admin = req.admin; // This is set by the adminProtector middleware
        res.json({
            message: 'Admin data retrieved successfully',
            admin: serializeAdmin(admin),
        });
    } catch (error) {
        next(error);
    }
};



const changePassword = async (req, res, next) => {
    try {
        const {
            currentPassword,
            newPassword,
            confirmPassword,
        } = req.body;

        // Check required fields
        if (!currentPassword || !newPassword || !confirmPassword) {
            return res.status(400).json({
                message:
                    'Current password, new password, and confirmation are required',
            });
        }

        // Check whether new password and confirmation match
        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                message: 'New password and confirmation do not match',
            });
        }

        // Check minimum password length
        if (newPassword.length < 8) {
            return res.status(400).json({
                message: 'New password must be at least 8 characters',
            });
        }

        // Make sure new password is different
        // from the current password
        if (currentPassword === newPassword) {
            return res.status(400).json({
                message:
                    'New password must be different from your current password',
            });
        }

        // Find the currently authenticated admin
        // +password is required because password is hidden by the model
        const admin = await AdminModel.findById(req.admin._id)
            .select('+password');

        if (!admin) {
            return res.status(404).json({
                message: 'Admin not found',
            });
        }

        // Verify current password
        const isMatch = await bcrypt.compare(
            currentPassword,
            admin.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: 'Current password is incorrect',
            });
        }

        // Hash the new password
        admin.password = await bcrypt.hash(newPassword, 10);

        // Save updated password
        await admin.save();

        // Success response
        res.json({
            message: 'Password updated successfully',
        });
    } catch (error) {
        next(error);
    }
};

export { loginAdmin, serializeAdmin, getMe, changePassword };
