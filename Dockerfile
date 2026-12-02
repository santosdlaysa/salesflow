# Etapa 1: compila e publica a API (imagem com o SDK)
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY src/SalesFlow.Api/SalesFlow.Api.csproj src/SalesFlow.Api/
RUN dotnet restore src/SalesFlow.Api/SalesFlow.Api.csproj
COPY src/ src/
RUN dotnet publish src/SalesFlow.Api/SalesFlow.Api.csproj -c Release -o /app --no-restore

# Etapa 2: imagem final só com o runtime (bem menor)
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app .
EXPOSE 8080
ENTRYPOINT ["dotnet", "SalesFlow.Api.dll"]
