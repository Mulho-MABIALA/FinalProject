const mongoose = require('mongoose');

// Schéma pour la localisation (GeoJSON)
const locationSchema = new mongoose.Schema({
  address: {
    type: String,
    required: [true, 'L\'adresse est requise'],
    trim: true
  },
  city: {
    type: String,
    required: [true, 'La ville est requise'],
    trim: true
  },
  postalCode: {
    type: String,
    trim: true
  },
  coordinates: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: [true, 'Les coordonnées GPS sont requises'],
      validate: {
        validator: function(coords) {
          return coords.length === 2 && 
                 coords[0] >= -180 && coords[0] <= 180 && // longitude
                 coords[1] >= -90 && coords[1] <= 90;      // latitude
        },
        message: 'Coordonnées GPS invalides'
      }
    }
  },
  landmark: {
    type: String,
    trim: true
  }
}, { _id: false });

// Schéma pour les images
const imageSchema = new mongoose.Schema({
  url: {
    type: String,
    required: true
  },
  caption: {
    type: String,
    trim: true
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  }
}, { _id: true });

// Schéma pour l'historique des statuts
const statusHistorySchema = new mongoose.Schema({
  status: {
    type: String,
    enum: ['received', 'in_progress', 'resolved', 'rejected'],
    required: true
  },
  changedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  comment: {
    type: String,
    trim: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
}, { _id: true });

// Schéma pour les facteurs de priorité
const priorityFactorsSchema = new mongoose.Schema({
  reportCount: {
    type: Number,
    default: 1,
    min: 0
  },
  dangerLevel: {
    type: Number,
    default: 1,
    min: 1,
    max: 5
  },
  sensitiveZoneProximity: {
    type: Number,
    default: null // Distance en mètres
  },
  ageInDays: {
    type: Number,
    default: 0,
    min: 0
  }
}, { _id: false });

// Schéma pour l'analyse IA
const aiAnalysisSchema = new mongoose.Schema({
  autoCategory: {
    type: String,
    enum: ['route', 'lighting', 'waste', 'water', 'security', 'flooding', 'other']
  },
  confidence: {
    type: Number,
    min: 0,
    max: 1,
    default: 0
  },
  detectedObjects: {
    type: [String],
    default: []
  },
  urgencyEstimate: {
    type: String,
    enum: ['low', 'moderate', 'important', 'urgent']
  }
}, { _id: false });

// Schéma pour le regroupement
const groupingSchema = new mongoose.Schema({
  isGrouped: {
    type: Boolean,
    default: false
  },
  groupId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ReportGroup',
    default: null
  },
  similarReports: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Report'
  }]
}, { _id: false });

// Schéma pour l'intervention
const interventionSchema = new mongoose.Schema({
  startedAt: {
    type: Date,
    default: null
  },
  completedAt: {
    type: Date,
    default: null
  },
  beforePhotos: {
    type: [String],
    default: []
  },
  afterPhotos: {
    type: [String],
    default: []
  },
  agentComments: {
    type: String,
    trim: true
  },
  resourcesUsed: {
    type: [String],
    default: []
  },
  cost: {
    type: Number,
    min: 0,
    default: 0
  }
}, { _id: false });

// Schéma pour les commentaires
const commentSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  text: {
    type: String,
    required: [true, 'Le commentaire ne peut pas être vide'],
    trim: true,
    minlength: [1, 'Le commentaire doit contenir au moins 1 caractère'],
    maxlength: [1000, 'Le commentaire ne peut pas dépasser 1000 caractères']
  },
  isInternal: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, { _id: true });

// Schéma principal Report
const reportSchema = new mongoose.Schema({
  reportNumber: {
    type: String,
    unique: true,
    required: true
  },
  
  // Informations du signalement
  title: {
    type: String,
    required: [true, 'Le titre est requis'],
    trim: true,
    minlength: [5, 'Le titre doit contenir au moins 5 caractères'],
    maxlength: [200, 'Le titre ne peut pas dépasser 200 caractères']
  },
  description: {
    type: String,
    required: [true, 'La description est requise'],
    trim: true,
    minlength: [20, 'La description doit contenir au moins 20 caractères'],
    maxlength: [2000, 'La description ne peut pas dépasser 2000 caractères']
  },
  category: {
    type: String,
    enum: {
      values: ['route', 'lighting', 'waste', 'water', 'security', 'flooding', 'other'],
      message: 'Catégorie invalide'
    },
    required: [true, 'La catégorie est requise']
  },
  
  // Localisation
  location: {
    type: locationSchema,
    required: true
  },
  
  // Médias
  images: {
    type: [imageSchema],
    validate: {
      validator: function(images) {
        return images.length >= 1 && images.length <= 5;
      },
      message: 'Vous devez fournir entre 1 et 5 images'
    }
  },
  
  // Statut et suivi
  status: {
    type: String,
    enum: {
      values: ['received', 'in_progress', 'resolved', 'rejected'],
      message: 'Statut invalide'
    },
    default: 'received'
  },
  statusHistory: {
    type: [statusHistorySchema],
    default: []
  },
  
  // Priorisation
  priority: {
    type: String,
    enum: ['low', 'moderate', 'important', 'urgent'],
    default: 'moderate'
  },
  priorityScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 50
  },
  urgencyLevel: {
    type: Number,
    min: 1,
    max: 5,
    default: 3
  },
  
  // Calcul de priorité
  priorityFactors: {
    type: priorityFactorsSchema,
    default: () => ({})
  },
  
  // IA et regroupement
  aiAnalysis: {
    type: aiAnalysisSchema,
    default: () => ({})
  },
  
  grouping: {
    type: groupingSchema,
    default: () => ({})
  },
  
  // Attribution et intervention
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  assignedAt: {
    type: Date,
    default: null
  },
  estimatedResolutionTime: {
    type: Number, // en heures
    min: 0,
    default: null
  },
  actualResolutionTime: {
    type: Number, // en heures
    min: 0,
    default: null
  },
  
  intervention: {
    type: interventionSchema,
    default: () => ({})
  },
  
  // Engagement citoyen
  supportCount: {
    type: Number,
    default: 0,
    min: 0
  },
  supportedBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  views: {
    type: Number,
    default: 0,
    min: 0
  },
  shares: {
    type: Number,
    default: 0,
    min: 0
  },
  
  // Créateur
  reportedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Le créateur du signalement est requis']
  },
  isAnonymous: {
    type: Boolean,
    default: false
  },
  
  // Commentaires
  comments: {
    type: [commentSchema],
    default: []
  },
  
  // Rejet
  rejectionReason: {
    type: String,
    trim: true,
    default: null
  },
  rejectedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  rejectedAt: {
    type: Date,
    default: null
  },
  
  // Métadonnées
  isActive: {
    type: Boolean,
    default: true
  },
  resolvedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true, // createdAt et updatedAt automatiques
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// INDEX pour optimiser les requêtes
reportSchema.index({ reportNumber: 1 }, { unique: true });
reportSchema.index({ status: 1 });
reportSchema.index({ category: 1 });
reportSchema.index({ priority: 1 });
reportSchema.index({ priorityScore: -1 });
reportSchema.index({ createdAt: -1 });
reportSchema.index({ reportedBy: 1 });
reportSchema.index({ assignedTo: 1 });
reportSchema.index({ 'location.coordinates': '2dsphere' }); // Index géospatial

// Index composé pour les requêtes fréquentes
reportSchema.index({ status: 1, priority: -1, createdAt: -1 });
reportSchema.index({ category: 1, status: 1 });

// MIDDLEWARE PRE-SAVE : Générer le numéro de signalement unique
reportSchema.pre('save', async function(next) {
  if (this.isNew && !this.reportNumber) {
    const year = new Date().getFullYear();
    const count = await mongoose.model('Report').countDocuments();
    this.reportNumber = `RPT-${year}-${String(count + 1).padStart(6, '0')}`;
  }
  next();
});

// MIDDLEWARE PRE-SAVE : Ajouter l'historique du statut
reportSchema.pre('save', function(next) {
  if (this.isModified('status') && !this.isNew) {
    // L'historique sera ajouté via la méthode updateStatus
  }
  next();
});

// MIDDLEWARE PRE-SAVE : Calculer l'âge en jours
reportSchema.pre('save', function(next) {
  if (this.createdAt) {
    const ageMs = Date.now() - this.createdAt.getTime();
    this.priorityFactors.ageInDays = Math.floor(ageMs / (1000 * 60 * 60 * 24));
  }
  next();
});

// MÉTHODE INSTANCE : Calculer le score de priorité
reportSchema.methods.calculatePriorityScore = function() {
  const weights = {
    reportCount: 0.30,
    dangerLevel: 0.35,
    sensitiveZoneProximity: 0.25,
    age: 0.10
  };
  
  const factors = this.priorityFactors;
  
  // Normaliser reportCount (max 10)
  const reportCountScore = Math.min(factors.reportCount / 10, 1) * 100;
  
  // Normaliser dangerLevel (1-5)
  const dangerScore = (factors.dangerLevel / 5) * 100;
  
  // Normaliser sensitiveZoneProximity (inversé: plus proche = plus urgent)
  let proximityScore = 0;
  if (factors.sensitiveZoneProximity !== null) {
    proximityScore = Math.max(0, 100 - (factors.sensitiveZoneProximity / 1000) * 100);
  }
  
  // Normaliser age (max 30 jours)
  const ageScore = Math.min(factors.ageInDays / 30, 1) * 100;
  
  // Calculer le score final
  this.priorityScore = Math.round(
    (reportCountScore * weights.reportCount) +
    (dangerScore * weights.dangerLevel) +
    (proximityScore * weights.sensitiveZoneProximity) +
    (ageScore * weights.age)
  );
  
  // Déterminer la priorité basée sur le score
  if (this.priorityScore >= 80) {
    this.priority = 'urgent';
  } else if (this.priorityScore >= 60) {
    this.priority = 'important';
  } else if (this.priorityScore >= 40) {
    this.priority = 'moderate';
  } else {
    this.priority = 'low';
  }
  
  return this.priorityScore;
};

// MÉTHODE INSTANCE : Mettre à jour le statut
reportSchema.methods.updateStatus = async function(newStatus, userId, comment = '') {
  if (!['received', 'in_progress', 'resolved', 'rejected'].includes(newStatus)) {
    throw new Error('Statut invalide');
  }
  
  // Ajouter à l'historique
  this.statusHistory.push({
    status: newStatus,
    changedBy: userId,
    comment: comment,
    timestamp: new Date()
  });
  
  this.status = newStatus;
  
  // Si résolu, enregistrer la date
  if (newStatus === 'resolved') {
    this.resolvedAt = new Date();
    
    // Calculer le temps réel de résolution
    if (this.intervention.startedAt) {
      const resolutionMs = this.resolvedAt - this.intervention.startedAt;
      this.actualResolutionTime = Math.round(resolutionMs / (1000 * 60 * 60)); // en heures
    }
  }
  
  await this.save();
};

// MÉTHODE INSTANCE : Assigner à un agent
reportSchema.methods.assignToAgent = async function(agentId) {
  this.assignedTo = agentId;
  this.assignedAt = new Date();
  await this.save();
};

// MÉTHODE INSTANCE : Ajouter un soutien
reportSchema.methods.addSupport = async function(userId) {
  if (!this.supportedBy.includes(userId)) {
    this.supportedBy.push(userId);
    this.supportCount += 1;
    await this.save();
  }
};

// MÉTHODE INSTANCE : Retirer un soutien
reportSchema.methods.removeSupport = async function(userId) {
  const index = this.supportedBy.indexOf(userId);
  if (index > -1) {
    this.supportedBy.splice(index, 1);
    this.supportCount = Math.max(0, this.supportCount - 1);
    await this.save();
  }
};

// MÉTHODE INSTANCE : Incrémenter les vues
reportSchema.methods.incrementViews = async function() {
  this.views += 1;
  await this.save({ validateBeforeSave: false });
};

// MÉTHODE INSTANCE : Incrémenter les partages
reportSchema.methods.incrementShares = async function() {
  this.shares += 1;
  await this.save({ validateBeforeSave: false });
};

// MÉTHODE INSTANCE : Ajouter un commentaire
reportSchema.methods.addComment = async function(userId, text, isInternal = false) {
  this.comments.push({
    user: userId,
    text: text,
    isInternal: isInternal,
    createdAt: new Date()
  });
  await this.save();
};

// MÉTHODE INSTANCE : Rejeter le signalement
reportSchema.methods.rejectReport = async function(userId, reason) {
  if (!reason || reason.trim().length === 0) {
    throw new Error('Une raison de rejet est requise');
  }
  
  this.status = 'rejected';
  this.rejectionReason = reason;
  this.rejectedBy = userId;
  this.rejectedAt = new Date();
  
  // Ajouter à l'historique
  this.statusHistory.push({
    status: 'rejected',
    changedBy: userId,
    comment: reason,
    timestamp: new Date()
  });
  
  await this.save();
};

// MÉTHODE STATIQUE : Trouver les signalements à proximité
reportSchema.statics.findNearby = async function(longitude, latitude, maxDistance = 500) {
  return await this.find({
    'location.coordinates': {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [longitude, latitude]
        },
        $maxDistance: maxDistance // en mètres
      }
    },
    isActive: true
  });
};

// MÉTHODE STATIQUE : Trouver des signalements similaires (pour regroupement IA)
reportSchema.statics.findSimilar = async function(reportId, category, longitude, latitude, radius = 100) {
  const report = await this.findById(reportId);
  if (!report) return [];
  
  return await this.find({
    _id: { $ne: reportId },
    category: category,
    status: { $in: ['received', 'in_progress'] },
    'location.coordinates': {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [longitude, latitude]
        },
        $maxDistance: radius
      }
    },
    isActive: true
  });
};

// MÉTHODE STATIQUE : Obtenir les statistiques par catégorie
reportSchema.statics.getStatsByCategory = async function() {
  return await this.aggregate([
    {
      $group: {
        _id: '$category',
        total: { $sum: 1 },
        received: {
          $sum: { $cond: [{ $eq: ['$status', 'received'] }, 1, 0] }
        },
        inProgress: {
          $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] }
        },
        resolved: {
          $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] }
        },
        rejected: {
          $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] }
        },
        avgPriorityScore: { $avg: '$priorityScore' }
      }
    },
    { $sort: { total: -1 } }
  ]);
};

// MÉTHODE STATIQUE : Obtenir les signalements urgents
reportSchema.statics.getUrgentReports = async function() {
  return await this.find({
    priority: 'urgent',
    status: { $in: ['received', 'in_progress'] },
    isActive: true
  })
  .populate('reportedBy', 'firstName lastName avatar')
  .populate('assignedTo', 'firstName lastName agentInfo')
  .sort({ priorityScore: -1, createdAt: 1 });
};

// MÉTHODE STATIQUE : Obtenir le temps moyen de résolution
reportSchema.statics.getAverageResolutionTime = async function() {
  const result = await this.aggregate([
    {
      $match: {
        status: 'resolved',
        actualResolutionTime: { $ne: null }
      }
    },
    {
      $group: {
        _id: null,
        avgTime: { $avg: '$actualResolutionTime' },
        minTime: { $min: '$actualResolutionTime' },
        maxTime: { $max: '$actualResolutionTime' },
        count: { $sum: 1 }
      }
    }
  ]);
  
  return result.length > 0 ? result[0] : null;
};

// MÉTHODE STATIQUE : Obtenir les zones problématiques (heatmap)
reportSchema.statics.getProblematicZones = async function() {
  return await this.aggregate([
    {
      $match: {
        isActive: true,
        status: { $in: ['received', 'in_progress'] }
      }
    },
    {
      $group: {
        _id: {
          city: '$location.city',
          coordinates: '$location.coordinates.coordinates'
        },
        reportCount: { $sum: 1 },
        urgentCount: {
          $sum: { $cond: [{ $eq: ['$priority', 'urgent'] }, 1, 0] }
        },
        avgPriorityScore: { $avg: '$priorityScore' }
      }
    },
    { $sort: { reportCount: -1 } },
    { $limit: 20 }
  ]);
};

// VIRTUAL : Durée depuis la création
reportSchema.virtual('ageInHours').get(function() {
  if (!this.createdAt) return 0;
  const ageMs = Date.now() - this.createdAt.getTime();
  return Math.floor(ageMs / (1000 * 60 * 60));
});

// VIRTUAL : Taux d'engagement
reportSchema.virtual('engagementRate').get(function() {
  if (this.views === 0) return 0;
  return ((this.supportCount + this.comments.length + this.shares) / this.views * 100).toFixed(2);
});

// VIRTUAL : Est en retard ?
reportSchema.virtual('isOverdue').get(function() {
  if (this.status === 'resolved' || !this.estimatedResolutionTime) return false;
  const estimatedResolveDate = new Date(this.createdAt.getTime() + this.estimatedResolutionTime * 60 * 60 * 1000);
  return Date.now() > estimatedResolveDate;
});

// Créer et exporter le modèle
const Report = mongoose.model('Report', reportSchema);

module.exports = Report;