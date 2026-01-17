/**
 * Choice: représente une option pour les questions avec choix multiples
 */
export type Choice = {
  id?: string;
  value: string;
  label: string;
  disabled?: boolean;
  hint?: string;
  order?: number;
  icon?: string;
  color?: string;
  allowOther?: boolean;
  translations: { [lang: string]: { label: string } };
};

/**
 * TranslationMap: gère les traductions pour les champs de la question
 */
export type TranslationMap = {
  label?: string;
  description?: string;
  placeholder?: string;
  errorMessage?: string;
  choices?: { [choiceValue: string]: string };
  title?: string; // Pour les sections
};

/**
 * LogicConfig: définit les règles logiques pour la question
 */
export type LogicConfig = {
  visibilityCondition?: string;
  enabledCondition?: string;
  showIf?: string;
  hideIf?: string;
  jumpTo?: string;
  prepopulateFrom?: string;
};

/**
 * ValidationConfig: définit les règles de validation pour la question
 */
export type ValidationConfig = {
  required?: boolean | string;
  requiredIf?: string;
  minLength?: number | null;
  maxLength?: number | null;
  min?: number | null;
  max?: number | null;
  step?: number | null;
  pattern?: string | null;
  patternFlags?: string | null;
  unique?: { endpoint: string; debounce?: number } | null;
  asyncValidation?: { endpoint: string; debounce?: number } | null;
  validationLevel?: 'error' | 'warning' | 'info';
  errorMessage?: string | null;
  warningMessage?: string | null;
  successMessage?: string | null;
  customValidatorRef?: string | null;
};

/**
 * StyleConfig: définit les options de style pour la question
 */
export interface StyleConfig {
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: '300' | 'normal' | '600' | 'bold';
  color?: string;
  backgroundColor?: string;
  borderWidth?: number;
  borderColor?: string;
  borderRadius?: number;
  labelPosition?: 'top' | 'left' | 'inline';
  textAlign?: 'left' | 'center' | 'right';
  shadow?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  animation?: string;
  inputWidth?: string;
  padding?: number;
  marginBottom?: number;
}

/**
 * StorageConfig: définit les options de stockage pour les réponses
 */
export type StorageConfig = {
  storageFieldType?: 'string' | 'number' | 'array' | 'object' | 'fileRef';
  dbCollection?: string | null;
  serialize?: { format?: string | null };
  maskOnExport?: boolean;
  retentionDays?: number | null;
  encryptionAtRest?: boolean;
};

/**
 * ScoringConfig: définit les options de notation pour la question
 */
export type ScoringConfig = {
  enabled?: boolean;
  weight?: number;
  scoreFunction?: string | null;
  categoryMap?: { [value: string]: string } | null;
  passingThreshold?: number | null;
};

/**
 * ExtendedQuestion: modèle pour une question configurable
 */
export type ExtendedQuestion = {
  id: string;
  questionNumber: number; // Numéro auto-généré pour la question, passé par la page parent
  key: string;
  analyticsKey?: string; // Clé pour exportation analytique (ex. : colonne Excel)
  version?: number;
  createdBy?: string | null;
  updatedBy?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  enabled?: boolean;
  published?: boolean;
  archived?: boolean;
  visibility?: 'public' | 'private' | 'restricted';
  template?: boolean;
  label: string;
  description?: string | null;
  longDescription?: string | null;
  placeholder?: string | null;
  sampleAnswer?: string | null;
  order?: number;
  tags?: string[];
  tagsString?: string;
  translations?: { [lang: string]: TranslationMap };
  type:
    | 'text'
    |  'email'
    | 'textarea'
    | 'number'
    | 'range'
    | 'checkbox'
    
    | 'date'
    | 'time'
    | 'datetime-local'
    | 'week'
    | 'month'
    | 'select'
    | 'multiselect'
    | 'radio'
    | 'checkboxes'
    | 'boolean'
    | 'file'
    | 'image'
    | 'signature'
    | 'rating'
    | 'matrix'
    | 'table'
    | 'ranking'
    | 'tagsInput'
    | 'color'
    | 'barcode'
    | 'location'
    | 'photoCapture'
    | 'videoCapture'
    | 'audioRecord'
    | 'password'
    | 'codeEditor'
    | 'calculation'
    | 'captcha'
    | 'custom';
  choices?: Choice[];
  multiple?: boolean;
  allowOther?: boolean;
  choiceLayout?: 'vertical' | 'horizontal' | 'grid';
  columns?: number;
  maxFiles?: number | null;
  allowedFileTypes?: string[] | null;
  maxFileSize?: number | null;
  imageConstraints?: { resolution?: string | null; aspectRatio?: string | null; crop?: boolean } | null;
  signatureOptions?: { penColor?: string; required?: boolean } | null;
  dateConstraints?: { minDate?: string | null; maxDate?: string | null; disabledDates?: string[] | null } | null;
  numberOptions?: { min?: number | null; max?: number | null; step?: number | null; precision?: number | null } | null;
  rangeOptions?: { min?: number; max?: number; step?: number; showTicks?: boolean } | null;
  mask?: string | null;
  autocomplete?: { static?: string[] | null; asyncEndpoint?: string | null } | null;
  rows?: number | null;
  readonly?: boolean;
  disabled?: boolean;
  translatable?: boolean;
  style?: StyleConfig;
  ariaLabel?: string | null;
  ariaDescribedBy?: string | null;
  ariaRequired?: boolean;
  ttsHint?: string | null;
  tabOrder?: number | null;
  direction?: 'ltr' | 'rtl' | null;
  localeSensitiveFormatting?: boolean;
  validation?: ValidationConfig;
  logic?: LogicConfig;
  group?: string | null;
  repeatable?: boolean;
  repeatMin?: number | null;
  repeatMax?: number | null;
  composite?: boolean;
  scoring?: ScoringConfig;
  hooks?: {
    onChange?: string | null;
    onBlur?: string | null;
    onValidate?: string | null;
    webhookOnAnswer?: { url: string; payloadTemplate?: string } | null;
    integration?: { name?: string; config?: any } | null;
  };
  storage?: StorageConfig;
  previewSample?: any;
  testCases?: any[];
  a_b_test?: { enabled?: boolean; variants?: any } | null;
  comments?: any[];
  locked?: boolean;
  customRenderer?: string | null;
  customProps?: any | null;
  schema?: any | null;
};

/**
 * Section: représente une section contenant des questions
 */
export interface Section {
  id: string;
  title: string;
  description?: string;
  questions: ExtendedQuestion[];
  subSections?: Section[];
  parentSectionId?: string | null;
  level: number;
  translations: { [lang: string]: TranslationMap };
};

/**
 * DataDisplayConfig: définit les options d'affichage pour les données supplémentaires
 */
export interface DataDisplayConfig {
  format: 'table' | 'shortText' | 'longText'; // Format d'affichage
  color?: string; // Couleur du texte ou du fond
  fontSize?: number; // Taille de la police
  textAlign?: 'left' | 'center' | 'right'; // Alignement du texte
  borderRadius?: number; // Rayon de bordure pour les tableaux
}

/**
 * AdditionalData: représente une donnée supplémentaire pour le rapport
 */
export interface AdditionalData {
  id: string; // Identifiant unique
  type: 'chart' | 'calculated' | 'existingCalculation'; // Type de donnée
  name: string; // Nom de la donnée
  chartType?: 'bar' | 'pie' | 'line'; // Type de graphique (si type est 'chart')
  questionIds?: string[]; // IDs des questions utilisées
  sectionIds?: string[]; // IDs des sections utilisées
  calculationId?: string; // ID du calcul existant (si type est 'existingCalculation')
  customLogic?: string; // Logique JavaScript pour les données calculées
  outputFormat?: 'number' | 'percentage' | 'text'; // Format de sortie
  displayConfig?: DataDisplayConfig; // Configuration de l'affichage
}

/**
 * CalculationRule: définit une règle de calcul
 */
export interface CalculationRule {
  id: string; // Identifiant unique du calcul
  name: string; // Nom du calcul (ex. "Score total")
  questionIds?: string[]; // IDs des questions utilisées comme paramètres
  sectionIds?: string[]; // IDs des sections utilisées comme paramètres
  operation: 'sum' | 'average' | 'count' | 'max' | 'min' | 'custom'; // Type d'opération
  customLogic?: string; // Logique JavaScript personnalisée pour l'opération "custom"
  outputFormat: 'number' | 'percentage' | 'text'; // Format de sortie du résultat
}

/**
 * PostReportAction: définit les actions post-rapport
 */
export interface PostReportAction {
  id: string; // Identifiant unique de l'action
  type: 'download_pdf' | 'request_expertise' | 'email_report' | 'archive'; // Type d'action
  enabled: boolean; // Indique si l'action est activée
  config?: {
    pdfTemplate?: 'standard' | 'detailed' | 'custom'; // Modèle pour le PDF
    expertiseType?: 'basic' | 'advanced'; // Type d'expertise demandée
    emailRecipients?: string[]; // Liste des destinataires pour l'envoi par e-mail
  }; // Configuration spécifique à l'action
}

/**
 * ReportConfig: définit la configuration du rapport
 */
export interface ReportConfig {
  id: string; // Identifiant unique du rapport
  title: string; // Titre du rapport
  sectionsToInclude: string[]; // IDs des sections à inclure dans le rapport
  additionalData: AdditionalData[]; // Liste des données supplémentaires
  calculations: CalculationRule[]; // Liste des calculs à effectuer
  postActions: PostReportAction[]; // Liste des actions post-rapport
  displayOptions: {
    showSummary: boolean; // Afficher le résumé
    showDetails: boolean; // Afficher les détails
    showCharts: boolean; // Afficher les graphiques
    chartType?: 'bar' | 'pie' | 'line'; // Type de graphique par défaut
    textFormat?: 'table' | 'shortText' | 'longText'; // Format par défaut pour les textes
    defaultColor?: string; // Couleur par défaut
    defaultFontSize?: number; // Taille de police par défaut
    defaultTextAlign?: 'left' | 'center' | 'right'; // Alignement par défaut
  }; // Options d'affichage
  translations?: { [key: string]: { title: string } }; // Support des traductions pour le titre
}
