import jwt from 'jsonwebtoken';
import ENV from '../config/env.js';
import AdminModel from '../models/admin.model.js';
const adminProtector = async (req, res, next) => {
    try {
        // Get Authorization header
        const authHeader = req.headers.authorization;

        // Check whether Bearer token exists
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                message: 'Not authorized. No token provided.',
            });
        }

        // Extract token from "Bearer <token>"
        const token = authHeader.split(' ')[1];

        if (!token) {
            return res.status(401).json({
                message: 'Not authorized. No token provided.',
            });
        }

        // Verify JWT token
        let decoded;

        try {
            decoded = jwt.verify(token, ENV.JWT_SECRET);
        } catch (error) {
            return res.status(401).json({
                message: 'Not authorized. Invalid or expired token.',
            });
        }

        // Find admin using ID stored inside JWT
        const admin = await AdminModel.findById(decoded.id);

        if (!admin) {
            return res.status(401).json({
                message: 'Not authorized. Admin not found.',
            });
        }

        // Check whether admin account is active
        if (!admin.isActive) {
            return res.status(403).json({
                message: 'Account is deactivated. Contact support.',
            });
        }

        // Attach admin to request object
        req.admin = admin;

        // Continue to next middleware/controller
        next();
    } catch (error) {
        next(error);
    }
};

export default adminProtector;