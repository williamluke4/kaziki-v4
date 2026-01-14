-- AlterTable
ALTER TABLE "Task" ADD COLUMN     "scheduledTimes" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "TaskInstance" ALTER COLUMN "dueDate" SET DATA TYPE TIMESTAMP(3);
