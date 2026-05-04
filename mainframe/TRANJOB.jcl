//TRANJOB   JOB (DEMO),'TRANSFER BATCH',CLASS=A,MSGCLASS=X,
//             NOTIFY=&SYSUID
//*-------------------------------------------------------------------
//* Job JCL de referencia para entorno IBM MVS / Hercules.
//* En desarrollo local, scripts/run-job.sh cumple el mismo rol:
//* compila si hace falta y ejecuta BANKBATCH con archivos PS.
//*-------------------------------------------------------------------
//* DD TRANS   -> fichero secuencial de entrada (TRANS.DAT)
//* DD CUENTAS -> maestro de cuentas               (CUENTAS.DAT)
//* DD REPORT  -> salida resultado batch           (REPORTE.DAT)
//*-------------------------------------------------------------------
//STEP1     EXEC PGM=BANKBATCH,
//             PARM=''
//*STEPLIB   DD DSN=DEMO.BANK.LOADLIB,DISP=SHR
//TRANS     DD DSN=DEMO.TRANS.TRANS,DISP=SHR,
//             UNIT=SYSDA,SPACE=(CYL,(1,1)),DCB=(RECFM=FB,LRECL=256)
//CUENTAS   DD DSN=DEMO.CUENTAS.MASTER,DISP=SHR,
//             UNIT=SYSDA,SPACE=(CYL,(1,1)),DCB=(RECFM=FB,LRECL=512)
//REPORT    DD DSN=DEMO.TRANS.REPORTE(+1),DISP=(NEW,CATLG,DELETE),
//             UNIT=SYSDA,SPACE=(CYL,(1,1)),DCB=(RECFM=FB,LRECL=256)
//SYSOUT    DD SYSOUT=*
//CEEDUMP   DD SYSOUT=*
//SYSUDUMP  DD SYSOUT=*
