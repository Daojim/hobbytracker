using HobbyTracker.Api.Contracts;
using HobbyTracker.Api.Infrastructure;
using HobbyTracker.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HobbyTracker.Api.Controllers;

/// <summary>
/// The admin's switch for sign-up: seeing it, opening it for one person, and closing it.
///
/// Apart from <see cref="AuthController"/>, which tells anybody whether it is open, for
/// <see cref="AccountController"/>'s reason: that controller is <c>[AllowAnonymous]</c> at class
/// level, which beats any <c>[Authorize]</c> on an action, so a switch placed there would be
/// anybody's.
///
/// All three answer the state they leave, so a press on Closed that finds a friend already in shows
/// who it was rather than only that it is closed.
/// </summary>
[ApiController]
[Authorize(Policy = AdminOnly.Policy)]
[Route("api/sign-up")]
public sealed class SignUpController(ISignUpService signUp) : ControllerBase
{
    /// <summary>Whether it is open, when it closes, and the newest account that is not yours.</summary>
    [HttpGet]
    [ProducesResponseType<SignUpDto>(StatusCodes.Status200OK)]
    public async Task<ActionResult<SignUpDto>> Get(CancellationToken cancellationToken) =>
        Ok(await signUp.StateAsync(cancellationToken));

    /// <summary>
    /// Opens it until the next new account, or for a day. Open already, the day starts again, and
    /// it is still one person's.
    /// </summary>
    [HttpPut]
    [ProducesResponseType<SignUpDto>(StatusCodes.Status200OK)]
    public async Task<ActionResult<SignUpDto>> Open(CancellationToken cancellationToken) =>
        Ok(await signUp.OpenAsync(cancellationToken));

    /// <summary>Closes it. Closed already, nothing changes.</summary>
    [HttpDelete]
    [ProducesResponseType<SignUpDto>(StatusCodes.Status200OK)]
    public async Task<ActionResult<SignUpDto>> Close(CancellationToken cancellationToken) =>
        Ok(await signUp.CloseAsync(cancellationToken));
}
