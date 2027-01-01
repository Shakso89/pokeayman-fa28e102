import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {workspaceDB,id} from './workspace-db.mjs';
test('restore missing dependencies, preserve legacy balances and reject unassigned teachers',async()=>{
 const {db,call}=await workspaceDB();
 const read=()=>call({p_role:1,p_actor:id(4),p_class:id(1),p_input:{action:'read'}});
 try{
 await db.exec(`create schema auth;create function auth.uid() returns uuid language sql as 'select null::uuid';
 alter table classes add column teacher_id uuid default '${id(4)}';
 drop table class_teachers,teacher_credits;
 alter table profiles drop column teacher_credits;`);
 await assert.rejects(read,{code:'42P01'});
 const sql=readFileSync('supabase/migrations/20270103100000_assignment_dependencies.sql','utf8');
 await db.exec(sql);
 assert.equal((await read()).workspace.credits,200);
 await db.exec('delete from class_teachers');
 await db.exec(sql);
 assert.equal((await read()).denied,true);
 }finally{await db.close()}
});
