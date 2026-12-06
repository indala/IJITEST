ALTER TABLE `submission_files`
MODIFY COLUMN `file_type` ENUM(
  'mainManuscript',
  'blindedManuscript',
  'titlePage',
  'rebuttalLetter',
  'pdfVersion',
  'copyrightForm',
  'supplementary',
  'feedback',
  'paymentProof',
  'reviewerPdf'
) NOT NULL;
