'use strict';
const {DataTypes:D}=require('sequelize');
module.exports={async up({context:q}){
 const dates={created_at:{type:D.DATE,allowNull:false},updated_at:{type:D.DATE,allowNull:false}};
 await q.createTable('arena_competitions',{id:{type:D.STRING(36),primaryKey:true},code:{type:D.STRING(12),unique:true,allowNull:false},owner_id:{type:D.STRING(80),allowNull:false},recovery_hash:{type:D.STRING(64),allowNull:false},status:{type:D.STRING(30),allowNull:false},is_public:{type:D.BOOLEAN,allowNull:false},document:{type:D.JSON,allowNull:false},...dates});
 await q.addIndex('arena_competitions',['status','updated_at']);
 await q.createTable('arena_guests',{id:{type:D.STRING(36),primaryKey:true},token_hash:{type:D.STRING(64),unique:true,allowNull:false},linked_user_id:{type:D.INTEGER.UNSIGNED,allowNull:true},name:{type:D.STRING(60),allowNull:false},crest:{type:D.STRING(20),allowNull:false},expires_at:{type:D.DATE,allowNull:false},...dates});
 await q.addIndex('arena_guests',['expires_at']);
 await q.createTable('arena_audits',{id:{type:D.BIGINT.UNSIGNED,primaryKey:true,autoIncrement:true},competition_id:{type:D.STRING(36),allowNull:false},actor:{type:D.STRING(80),allowNull:false},action:{type:D.STRING(60),allowNull:false},details:{type:D.JSON,allowNull:false},...dates});
 await q.addIndex('arena_audits',['competition_id','created_at']);
 await q.createTable('arena_ratings',{user_id:{type:D.INTEGER.UNSIGNED,primaryKey:true},rating:{type:D.DECIMAL(12,4),allowNull:false,defaultValue:1000},...dates});
},async down({context:q}){for(const t of ['arena_ratings','arena_audits','arena_guests','arena_competitions'])await q.dropTable(t);}};
