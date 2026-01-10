const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Schéma pour les informations d'adresse
const addressSchema = new mongoose.Schema({
  street: {
    type: String,
    trim: true
  },
  city: {
    type: String,
    trim: true
  },
  postalCode: {
    type: String,
    trim: true
  },
  coordinates: {
    latitude: {
      type: Number,
      min: -90,
      max: 90
    },
    longitude: {
      type: Number,
      min: -180,
      max: 180
    }
  }
}, { _id: false });

// Schéma pour les informations des agents
const agentInfoSchema = new mongoose.Schema({
  assignedZones: {
    type: [String],
    default: []
  },
  specializations: {
    type: [String],
    enum: ['Routes', 'Éclairage public', 'Déchets', 'Eau', 'Sécurité', 'Inondations', 'Autre'],
    default: []
  },
  interventionCount: {
    type: Number,
    default: 0,
    min: 0
  },
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  }
}, { _id: false });

// Schéma pour les statistiques des citoyens
const citizenStatsSchema = new mongoose.Schema({
  totalReports: {
    type: Number,
    default: 0,
    min: 0
  },
  resolvedReports: {
    type: Number,
    default: 0,
    min: 0
  },
  contributionScore: {
    type: Number,
    default: 0,
    min: 0
  }
}, { _id: false });

// Schéma pour les préférences
const preferencesSchema = new mongoose.Schema({
  notifications: {
    email: {
      type: Boolean,
      default: true
    },
    push: {
      type: Boolean,
      default: true
    },
    sms: {
      type: Boolean,
      default: false
    }
  },
  language: {
    type: String,
    enum: ['fr', 'en', 'wo', 'ar'],
    default: 'fr'
  }
}, { _id: false });

// Schéma principal User
const userSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required: [true, 'Le prénom est requis'],
    trim: true,
    minlength: [2, 'Le prénom doit contenir au moins 2 caractères'],
    maxlength: [50, 'Le prénom ne peut pas dépasser 50 caractères']
  },
  lastName: {
    type: String,
    required: [true, 'Le nom est requis'],
    trim: true,
    minlength: [2, 'Le nom doit contenir au moins 2 caractères'],
    maxlength: [50, 'Le nom ne peut pas dépasser 50 caractères']
  },
  email: {
    type: String,
    required: [true, 'L\'email est requis'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'Veuillez fournir un email valide'
    ]
  },
  password: {
    type: String,
    required: [true, 'Le mot de passe est requis'],
    minlength: [8, 'Le mot de passe doit contenir au moins 8 caractères'],
    select: false // Ne pas retourner le password par défaut dans les requêtes
  },
  phone: {
    type: String,
    trim: true,
    match: [
      /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/,
      'Veuillez fournir un numéro de téléphone valide'
    ]
  },
  role: {
    type: String,
    enum: {
      values: ['citizen', 'agent', 'admin'],
      message: 'Le rôle doit être citizen, agent ou admin'
    },
    default: 'citizen',
    required: true
  },
  avatar: {
    type: String,
    default: null
  },
  
  // Sous-schémas
  address: {
    type: addressSchema,
    default: () => ({})
  },
  
  agentInfo: {
    type: agentInfoSchema,
    default: null
  },
  
  citizenStats: {
    type: citizenStatsSchema,
    default: null
  },
  
  preferences: {
    type: preferencesSchema,
    default: () => ({})
  },
  
  // Métadonnées
  isActive: {
    type: Boolean,
    default: true
  },
  isAnonymous: {
    type: Boolean,
    default: false
  },
  lastLogin: {
    type: Date,
    default: null
  }
}, {
  timestamps: true, // Ajoute automatiquement createdAt et updatedAt
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// INDEX pour optimiser les requêtes
userSchema.index({ email: 1 });
userSchema.index({ role: 1 });
userSchema.index({ 'address.coordinates.latitude': 1, 'address.coordinates.longitude': 1 });
userSchema.index({ isActive: 1 });

// MIDDLEWARE PRE-SAVE : Hasher le mot de passe avant de sauvegarder
userSchema.pre('save', async function(next) {
  // Ne hasher que si le password a été modifié
  if (!this.isModified('password')) return next();
  
  try {
    // Générer le salt et hasher le password
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// MIDDLEWARE PRE-SAVE : Initialiser agentInfo ou citizenStats selon le rôle
userSchema.pre('save', function(next) {
  if (this.isNew) {
    if (this.role === 'agent' && !this.agentInfo) {
      this.agentInfo = {
        assignedZones: [],
        specializations: [],
        interventionCount: 0,
        rating: 0
      };
    }
    
    if (this.role === 'citizen' && !this.citizenStats) {
      this.citizenStats = {
        totalReports: 0,
        resolvedReports: 0,
        contributionScore: 0
      };
    }
  }
  next();
});

// MÉTHODE INSTANCE : Comparer les mots de passe
userSchema.methods.comparePassword = async function(candidatePassword) {
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    throw new Error('Erreur lors de la comparaison des mots de passe');
  }
};

// MÉTHODE INSTANCE : Obtenir les informations publiques de l'utilisateur
userSchema.methods.getPublicProfile = function() {
  const user = this.toObject();
  delete user.password;
  delete user.__v;
  return user;
};

// MÉTHODE INSTANCE : Mettre à jour la date de dernière connexion
userSchema.methods.updateLastLogin = async function() {
  this.lastLogin = new Date();
  await this.save({ validateBeforeSave: false });
};

// MÉTHODE INSTANCE : Incrémenter le compteur d'interventions (pour agents)
userSchema.methods.incrementInterventionCount = async function() {
  if (this.role === 'agent' && this.agentInfo) {
    this.agentInfo.interventionCount += 1;
    await this.save({ validateBeforeSave: false });
  }
};

// MÉTHODE INSTANCE : Incrémenter les statistiques citoyens
userSchema.methods.incrementReportStats = async function(resolved = false) {
  if (this.role === 'citizen' && this.citizenStats) {
    this.citizenStats.totalReports += 1;
    if (resolved) {
      this.citizenStats.resolvedReports += 1;
    }
    // Calculer le score de contribution (exemple simple)
    this.citizenStats.contributionScore = 
      (this.citizenStats.totalReports * 10) + 
      (this.citizenStats.resolvedReports * 5);
    
    await this.save({ validateBeforeSave: false });
  }
};

// MÉTHODE INSTANCE : Mettre à jour la note de l'agent
userSchema.methods.updateAgentRating = async function(newRating) {
  if (this.role === 'agent' && this.agentInfo) {
    const currentRating = this.agentInfo.rating || 0;
    const interventionCount = this.agentInfo.interventionCount || 1;
    
    // Moyenne pondérée
    this.agentInfo.rating = 
      ((currentRating * interventionCount) + newRating) / (interventionCount + 1);
    
    await this.save({ validateBeforeSave: false });
  }
};

// MÉTHODE STATIQUE : Trouver les agents disponibles dans une zone
userSchema.statics.findAvailableAgents = async function(zone, specialization = null) {
  const query = {
    role: 'agent',
    isActive: true,
    'agentInfo.assignedZones': zone
  };
  
  if (specialization) {
    query['agentInfo.specializations'] = specialization;
  }
  
  return await this.find(query)
    .select('-password')
    .sort({ 'agentInfo.interventionCount': 1 }); // Prioriser agents avec moins d'interventions
};

// MÉTHODE STATIQUE : Obtenir les statistiques globales des citoyens
userSchema.statics.getCitizenStatistics = async function() {
  return await this.aggregate([
    { $match: { role: 'citizen' } },
    {
      $group: {
        _id: null,
        totalCitizens: { $sum: 1 },
        totalReports: { $sum: '$citizenStats.totalReports' },
        totalResolved: { $sum: '$citizenStats.resolvedReports' },
        avgContributionScore: { $avg: '$citizenStats.contributionScore' }
      }
    }
  ]);
};

// MÉTHODE STATIQUE : Obtenir le classement des citoyens les plus actifs
userSchema.statics.getTopCitizens = async function(limit = 10) {
  return await this.find({ role: 'citizen' })
    .select('firstName lastName avatar citizenStats')
    .sort({ 'citizenStats.contributionScore': -1 })
    .limit(limit);
};

// VIRTUAL : Nom complet
userSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// VIRTUAL : Taux de résolution pour les citoyens
userSchema.virtual('resolutionRate').get(function() {
  if (this.role === 'citizen' && this.citizenStats && this.citizenStats.totalReports > 0) {
    return ((this.citizenStats.resolvedReports / this.citizenStats.totalReports) * 100).toFixed(2);
  }
  return 0;
});

// Créer et exporter le modèle
const User = mongoose.model('User', userSchema);

module.exports = User;