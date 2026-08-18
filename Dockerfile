FROM mcr.microsoft.com/powershell:lts-ubuntu-22.04

# Set working directory
WORKDIR /app

# Copy project files
COPY . .

# Expose the default port
EXPOSE 8080

# Environment variables
ENV PORT=8080

# Start the PowerShell server
CMD ["pwsh", "-ExecutionPolicy", "Bypass", "-File", "./server.ps1", "-Port", "8080"]
