/*
  Warnings:

  - Added the required column `description` to the `License` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "public"."License" ADD COLUMN     "description" TEXT NOT NULL;
