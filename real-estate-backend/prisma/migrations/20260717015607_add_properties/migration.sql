/*
  Warnings:

  - You are about to drop the column `features` on the `Property` table. All the data in the column will be lost.
  - You are about to drop the column `listingType` on the `Property` table. All the data in the column will be lost.
  - You are about to drop the column `status` on the `Property` table. All the data in the column will be lost.
  - You are about to alter the column `price` on the `Property` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,2)` to `DoublePrecision`.
  - You are about to drop the column `profileImageUrl` on the `User` table. All the data in the column will be lost.
  - The `role` column on the `User` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - You are about to drop the `KycApplication` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `PropertyMedia` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `bathrooms` to the `Property` table without a default value. This is not possible if the table is not empty.
  - Added the required column `bedrooms` to the `Property` table without a default value. This is not possible if the table is not empty.
  - Added the required column `location` to the `Property` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "KycApplication" DROP CONSTRAINT "KycApplication_userId_fkey";

-- DropForeignKey
ALTER TABLE "Property" DROP CONSTRAINT "Property_publisherId_fkey";

-- DropForeignKey
ALTER TABLE "PropertyMedia" DROP CONSTRAINT "PropertyMedia_propertyId_fkey";

-- AlterTable
ALTER TABLE "Property" DROP COLUMN "features",
DROP COLUMN "listingType",
DROP COLUMN "status",
ADD COLUMN     "bathrooms" INTEGER NOT NULL,
ADD COLUMN     "bedrooms" INTEGER NOT NULL,
ADD COLUMN     "images" TEXT[],
ADD COLUMN     "location" TEXT NOT NULL,
ALTER COLUMN "price" SET DATA TYPE DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "User" DROP COLUMN "profileImageUrl",
DROP COLUMN "role",
ADD COLUMN     "role" TEXT NOT NULL DEFAULT 'CLIENT';

-- DropTable
DROP TABLE "KycApplication";

-- DropTable
DROP TABLE "PropertyMedia";

-- DropEnum
DROP TYPE "KycStatus";

-- DropEnum
DROP TYPE "ListingType";

-- DropEnum
DROP TYPE "PropertyStatus";

-- DropEnum
DROP TYPE "Role";

-- AddForeignKey
ALTER TABLE "Property" ADD CONSTRAINT "Property_publisherId_fkey" FOREIGN KEY ("publisherId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
