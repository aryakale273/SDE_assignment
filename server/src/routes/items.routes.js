import { Router } from 'express';
import * as items from '../controllers/items.controller.js';
import { validate } from '../middleware/validate.js';
import { idParams } from '../validators/common.js';
import { createItemSchema, listItemsQuery, updateItemSchema } from '../validators/item.validators.js';

const router = Router();

router.get('/', validate(listItemsQuery, 'query'), items.listItems);
router.post('/', validate(createItemSchema), items.createItem);
router.get('/:id', validate(idParams, 'params'), items.getItem);
router.patch('/:id', validate(idParams, 'params'), validate(updateItemSchema), items.updateItem);
router.delete('/:id', validate(idParams, 'params'), items.deleteItem);

export default router;
