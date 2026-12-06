'use strict';
const {DataTypes:D}=require('sequelize');
module.exports={async up({context:q}){await q.addColumn('questions','custom_tournament_id',{type:D.INTEGER.UNSIGNED,allowNull:true});await q.addColumn('questions','answer_seconds',{type:D.SMALLINT.UNSIGNED,allowNull:true});await q.addIndex('questions',['custom_tournament_id','active']);},async down({context:q}){await q.removeIndex('questions',['custom_tournament_id','active']);await q.removeColumn('questions','answer_seconds');await q.removeColumn('questions','custom_tournament_id');}};
