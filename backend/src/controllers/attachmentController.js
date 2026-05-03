import {
  addConsumerAttachments,
  deleteConsumerAttachment,
  listConsumerAttachments,
  parseMultipartRequest
} from '../services/attachmentService.js';

export async function listAttachments(req, res, next) {
  try {
    res.status(200).json({
      data: await listConsumerAttachments(
        req.params.caseNumber,
        req.query?.draftToken
      )
    });
  } catch (error) {
    next(error);
  }
}

export async function uploadAttachments(req, res, next) {
  try {
    const { fields, files } = await parseMultipartRequest(req);

    res.status(201).json({
      data: await addConsumerAttachments(
        req.params.caseNumber,
        fields.draftToken,
        files,
        fields
      )
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteAttachment(req, res, next) {
  try {
    res.status(200).json({
      data: await deleteConsumerAttachment(
        req.params.caseNumber,
        req.params.attachmentId,
        req.body?.draftToken || req.query?.draftToken
      )
    });
  } catch (error) {
    next(error);
  }
}
