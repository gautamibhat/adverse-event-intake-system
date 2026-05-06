import { AppError } from '../utils/appError.js';
import { lookupDrugReference } from '../services/externalDrugService.js';
import { searchMeddraTerms } from '../services/meddraTermService.js';

const MIN_DRUG_NAME_LENGTH = 3;

export async function lookupDrug(req, res, next) {
  try {
    const name = String(req.query?.name || '').trim();

    if (!name) {
      throw new AppError('Drug name is required.', 400);
    }

    if (name.length < MIN_DRUG_NAME_LENGTH) {
      throw new AppError(`Drug name must be at least ${MIN_DRUG_NAME_LENGTH} characters.`, 400);
    }

    res.json(await lookupDrugReference(name));
  } catch (error) {
    next(error);
  }
}

export async function lookupMeddraTerms(req, res, next) {
  try {
    const data = await searchMeddraTerms({
      query: req.query?.q,
      lookupType: req.query?.type,
      limit: req.query?.limit
    });

    res.json({
      success: true,
      data
    });
  } catch (error) {
    next(error);
  }
}
