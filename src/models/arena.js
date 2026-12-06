'use strict';
const {DataTypes:D}=require('sequelize');const db=require('../config/database');
const Competition=db.define('ArenaCompetition',{id:{type:D.STRING(36),primaryKey:true},code:D.STRING(12),ownerId:D.STRING(80),recoveryHash:D.STRING(64),status:D.STRING(30),isPublic:D.BOOLEAN,document:D.JSON},{tableName:'arena_competitions'});
const Guest=db.define('ArenaGuest',{id:{type:D.STRING(36),primaryKey:true},tokenHash:D.STRING(64),linkedUserId:D.INTEGER.UNSIGNED,name:D.STRING(60),crest:D.STRING(20),expiresAt:D.DATE},{tableName:'arena_guests'});
const Audit=db.define('ArenaAudit',{id:{type:D.BIGINT.UNSIGNED,primaryKey:true,autoIncrement:true},competitionId:D.STRING(36),actor:D.STRING(80),action:D.STRING(60),details:D.JSON},{tableName:'arena_audits'});
const Rating=db.define('ArenaRating',{userId:{type:D.INTEGER.UNSIGNED,primaryKey:true},rating:D.DECIMAL(12,4)},{tableName:'arena_ratings'});
module.exports={Competition,Guest,Audit,Rating};
