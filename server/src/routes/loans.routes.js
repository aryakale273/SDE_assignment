import { Router } from 'express';
import * as loans from '../controllers/loans.controller.js';
import { validate } from '../middleware/validate.js';
import { idParams } from '../validators/common.js';
import {
  createLoanSchema,
  extendLoanSchema,
  listLoansQuery,
  returnLoanSchema,
} from '../validators/loan.validators.js';

const router = Router();

router.get('/summary', loans.getSummary);
router.get('/', validate(listLoansQuery, 'query'), loans.listLoans);
router.post('/', validate(createLoanSchema), loans.createLoan);
router.patch('/:id/return', validate(idParams, 'params'), validate(returnLoanSchema), loans.returnLoan);
router.patch('/:id/extend', validate(idParams, 'params'), validate(extendLoanSchema), loans.extendLoan);

export default router;
