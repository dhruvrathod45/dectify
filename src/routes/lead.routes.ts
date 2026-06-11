import { Router } from 'express';
import { LeadController } from '../controllers/lead.controller';
import { authenticate } from '../middleware/auth.middleware';
import multer from 'multer';

const router = Router();
const leadController = new LeadController();

// Configure multer to store files in memory with a 10MB limit
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

// Protect all routes with unified authentication middleware (API Key or JWT)
router.use(authenticate);

// CRUD routes
router.post('/', leadController.createLead);
router.get('/', leadController.getLeads);
router.get('/:id', leadController.getLeadById);
router.put('/:id', leadController.updateLead);
router.delete('/:id', leadController.deleteLead);

// Bulk import route
router.post('/import', upload.single('file'), leadController.importLeads);

export default router;
