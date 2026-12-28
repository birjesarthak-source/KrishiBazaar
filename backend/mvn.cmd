@echo off
set "JAVA_HOME=C:\Program Files\Java\jdk-26.0.1"
"%JAVA_HOME%\bin\java.exe" -version >nul 2>&1
if errorlevel 1 (
  echo JAVA_HOME points to an unavailable JDK: %JAVA_HOME%
  exit /b 1
)
"C:\Users\birje\.copilot\session-state\6d81c46e-64a9-4c0e-8f9b-8f6765dea709\files\maven\apache-maven-3.10.3\bin\mvn.cmd" %*
