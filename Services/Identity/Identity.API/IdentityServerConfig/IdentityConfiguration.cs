using IdentityModel;
using IdentityServer4.EntityFramework.Entities;
using IdentityServer4.Models;
using IdentityServer4.Test;
using Microsoft.Extensions.Configuration;
using System;
using System.Collections.Generic;
using System.Security.Claims;
/*using ApiResource = IdentityServer4.EntityFramework.Entities.ApiResource;
using ApiScope = IdentityServer4.EntityFramework.Entities.ApiScope;
using IdentityResource = IdentityServer4.EntityFramework.Entities.IdentityResource;
using Client = IdentityServer4.EntityFramework.Entities.Client;
using Secret = IdentityServer4.EntityFramework.Entities.Secret;*/
using ApiResource = IdentityServer4.Models.ApiResource;
using ApiScope = IdentityServer4.Models.ApiScope;
using Client = IdentityServer4.Models.Client;
using IdentityResource = IdentityServer4.Models.IdentityResource;
using Secret = IdentityServer4.Models.Secret;

namespace Identity.API.IdentityServerConfig
{
    public class IdentityConfiguration
    {
        public static IEnumerable<Client> Clients(IConfiguration configuration)
        {
            return new Client[]
            {
                //Block 2:  MVC client using hybrid flow
                new Client
                {
                    ClientId = "webclient",
                    ClientName = "Web Client",
                    RequireConsent = false,
                    AllowedGrantTypes = GrantTypes.HybridAndClientCredentials,
                    ClientSecrets = { new Secret(RequireSetting(configuration, "IdentityServer:ClientSecrets:WebClient").Sha256()) },

                    RedirectUris = { "https://localhost:5002/signin-oidc" },
                    FrontChannelLogoutUri = "https://localhost:5002/signout-oidc",
                    PostLogoutRedirectUris = { "https://localhost:5002/signout-callback-oidc" },

                    AllowOfflineAccess = true,
                    AllowedScopes = { "openid", "profile", "identity.api","test.api" }
                },

                //Block 3: SPA client using Code flow
                new Client
                {
                    ClientId = "spaclient",
                    ClientName = "SPA Client",
                    ClientUri = "https://localhost:5003",
                    RequireConsent = false,
                    AllowedGrantTypes = GrantTypes.Code,
                    RequirePkce = true,
                    RequireClientSecret = false,
                    AllowAccessTokensViaBrowser = true,

                    RedirectUris =
                    {
                        "https://localhost:5003/index.html",
                        "https://localhost:5003/callback.html"
                    },

                    PostLogoutRedirectUris = { "https://localhost:5003/index.html" },
                    AllowedCorsOrigins = { "https://localhost:5003" },

                    AllowedScopes = { "openid", "profile", "identity.api" ,"test.api" }
                },
                new Client
                {
                    ClientId = "identityClient",
                    ClientName = "Client Credentials Client",
                    AllowedGrantTypes = GrantTypes.ClientCredentials,
                    ClientSecrets = { new Secret(RequireSetting(configuration, "IdentityServer:ClientSecrets:IdentityClient").Sha256()) },
                    AllowedScopes = { "apiread", "apiwrite" }
                },
            };
        }

        public static IEnumerable<ApiResource> ApiResources(IConfiguration configuration)
        {
            var apiSecret = RequireSetting(configuration, "IdentityServer:ApiSecret").Sha256();

            return new ApiResource[]
           {
                new ApiResource("Cart.API")
                {
                    Scopes = new List<string> { "apiread", "apiwrite" },
                    ApiSecrets = new List<Secret> { new Secret(apiSecret) }
                },

                new ApiResource("Catalog.API")
                {
                    Scopes = new List<string> { "apiread", "apiwrite" },
                    ApiSecrets = new List<Secret> { new Secret(apiSecret) }
                },

                new ApiResource("Ordering.API")
                {
                    Scopes = new List<string> { "apiread", "apiwrite" },
                    ApiSecrets = new List<Secret> { new Secret(apiSecret) }
                }
           };
        }

        public static IEnumerable<ApiScope> ApiScopes()
        {
            return new ApiScope[]
            {
                    new ApiScope("apiread"),
                    new ApiScope("apiwrite"),
                    new ApiScope("openid"),
                    new ApiScope("profile"),
                    new ApiScope("identity.api"),
                    new ApiScope("test.api")
            };
        }

        public static List<TestUser> TestUsers(IConfiguration configuration)
        {
            return new List<TestUser>
            {
                new TestUser
                {
                    SubjectId = "test-user",
                    Username = RequireSetting(configuration, "IdentityServer:TestUser:Username"),
                    Password = RequireSetting(configuration, "IdentityServer:TestUser:Password"),
                    Claims =
                    {
                        new Claim(JwtClaimTypes.Name, "Test User"),
                        new Claim(JwtClaimTypes.GivenName, "Test"),
                        new Claim(JwtClaimTypes.FamilyName, "User"),
                        new Claim(JwtClaimTypes.WebSite, "https://example.invalid"),
                    }
                }
            };
        }

        private static string RequireSetting(IConfiguration configuration, string key)
        {
            var value = configuration[key];
            if (string.IsNullOrWhiteSpace(value))
            {
                throw new InvalidOperationException($"Missing required IdentityServer setting: {key}");
            }

            return value;
        }
    
        public static IEnumerable<IdentityResource> IdentityResources()
        {
            return new IdentityResource[]
            {
                new IdentityResources.OpenId(),
                new IdentityResources.Profile(),
            };
        }
    }
}