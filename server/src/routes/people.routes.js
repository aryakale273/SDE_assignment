import { Router } from 'express';
import * as people from '../controllers/people.controller.js';
import { validate } from '../middleware/validate.js';
import { idParams } from '../validators/common.js';
import { createPersonSchema, updatePersonSchema } from '../validators/person.validators.js';

const router = Router();

router.get('/', people.listPeople);
router.post('/', validate(createPersonSchema), people.createPerson);
router.get('/:id', validate(idParams, 'params'), people.getPerson);
router.patch('/:id', validate(idParams, 'params'), validate(updatePersonSchema), people.updatePerson);
router.delete('/:id', validate(idParams, 'params'), people.deletePerson);

export default router;
