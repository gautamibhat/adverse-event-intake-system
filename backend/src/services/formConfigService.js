import { aeCaseFormConfig } from '../config/consumerFieldConfig.js';
import { FormFieldOverride } from '../models/FormFieldOverride.js';
import { AppError } from '../utils/appError.js';
import { writeAuditLog } from './auditService.js';

function cloneConfig(config) {
  return structuredClone(config);
}

function getBaseField(sectionId, fieldPath) {
  const section = aeCaseFormConfig.sections.find((item) => item.id === sectionId);
  const field = section?.fields.find((item) => item.path === fieldPath);

  return { section, field };
}

function applyOverrides(baseConfig, overrides) {
  const overrideMap = new Map(overrides.map((override) => [override.fieldPath, override]));

  baseConfig.sections = baseConfig.sections.map((section) => ({
    ...section,
    fields: section.fields.map((field) => {
      const override = overrideMap.get(field.path);
      const enabled = override?.enabledOverride ?? field.enabled ?? true;
      const required = enabled ? override?.requiredOverride ?? field.required ?? false : false;

      return {
        ...field,
        required,
        enabled,
        requiredOverride: override?.requiredOverride ?? null,
        enabledOverride: override?.enabledOverride ?? null
      };
    })
  }));

  return baseConfig;
}

export async function getEffectiveFormConfig({ includeDisabled = true } = {}) {
  const overrides = await FormFieldOverride.find({
    formId: aeCaseFormConfig.formId,
    configVersion: aeCaseFormConfig.version
  });
  const config = applyOverrides(cloneConfig(aeCaseFormConfig), overrides);

  if (!includeDisabled) {
    config.sections = config.sections
      .map((section) => ({
        ...section,
        fields: section.fields.filter((field) => field.enabled !== false)
      }))
      .filter((section) => section.fields.length > 0);
  }

  return config;
}

export async function updateFieldOverride({ sectionId, fieldPath, required, enabled }, actor = null) {
  const { section, field } = getBaseField(sectionId, fieldPath);

  if (!section || !field) {
    throw new AppError('Field not found in base configuration', 404);
  }

  const previousConfig = await getEffectiveFormConfig();
  const previousField = previousConfig.sections
    .find((item) => item.id === sectionId)
    ?.fields.find((item) => item.path === fieldPath);
  const nextEnabled = Boolean(enabled);
  const nextRequired = nextEnabled ? Boolean(required) : false;

  const override = await FormFieldOverride.findOneAndUpdate(
    {
      formId: aeCaseFormConfig.formId,
      configVersion: aeCaseFormConfig.version,
      fieldPath
    },
    {
      $set: {
        sectionId,
        requiredOverride: nextRequired,
        enabledOverride: nextEnabled,
        updatedBy: actor?.id || null
      }
    },
    {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true
    }
  );

  await writeAuditLog({
    actor,
    action: 'FORM_FIELD_CONFIG_UPDATED',
    entityType: 'form-field',
    entityId: fieldPath,
    metadata: {
      sectionId,
      sectionLabel: section.label,
      fieldLabel: field.label,
      fieldPath,
      oldValue: {
        required: previousField?.required ?? false,
        enabled: previousField?.enabled ?? true
      },
      newValue: {
        required: nextRequired,
        enabled: nextEnabled
      }
    }
  });

  return override;
}

// export async function isFieldEnabled(fieldPath) {
//   const config = await getEffectiveFormConfig();

//   return config.sections.some((section) =>
//     section.fields.some((field) => field.path === fieldPath && field.enabled !== false)
//   );
// }
