import * as loanService from '../services/loan.service.js';

export async function listLoans(req, res) {
  res.json({ loans: await loanService.listLoans(req.user._id, req.valid.query) });
}

export async function createLoan(req, res) {
  const loan = await loanService.createLoan(req.user._id, req.valid.body);
  res.status(201).json({ loan });
}

export async function returnLoan(req, res) {
  res.json({ loan: await loanService.returnLoan(req.user._id, req.params.id, req.valid.body) });
}

export async function extendLoan(req, res) {
  res.json({ loan: await loanService.extendLoan(req.user._id, req.params.id, req.valid.body) });
}

export async function getSummary(req, res) {
  res.json(await loanService.getSummary(req.user._id));
}
